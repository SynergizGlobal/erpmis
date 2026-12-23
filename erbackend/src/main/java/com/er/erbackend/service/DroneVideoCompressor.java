package com.er.erbackend.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import com.er.erbackend.repo.DroneSurveyRepository;

import jakarta.annotation.PreDestroy;

/**
 * Compresses uploaded drone videos with FFmpeg: H.264 + AAC in MP4, capped at max-height
 * (1080p by default), with the index at the front so the browser can start playing at once.
 * One video at a time, so the server is not overloaded. The original stays playable until
 * the compressed copy is ready.
 */
@Service
public class DroneVideoCompressor {

    private static final Logger log = LoggerFactory.getLogger(DroneVideoCompressor.class);

    private final DroneSurveyRepository repository;
    private final Path storageDir;
    private final String ffmpeg;
    private final int maxHeight;
    private final int crf;
    private final String preset;
    private final boolean keepOriginal;
    private final long timeoutHours;

    /** Single worker: 4K encoding already uses all CPU cores. */
    private final ExecutorService worker = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "drone-compress");
        t.setDaemon(true);
        return t;
    });

    public DroneVideoCompressor(DroneSurveyRepository repository,
                                @Value("${drone.storage-path}") String storagePath,
                                @Value("${drone.ffmpeg-path:ffmpeg}") String ffmpeg,
                                @Value("${drone.compress.max-height:1080}") int maxHeight,
                                @Value("${drone.compress.crf:27}") int crf,
                                @Value("${drone.compress.preset:medium}") String preset,
                                @Value("${drone.compress.keep-original:false}") boolean keepOriginal,
                                @Value("${drone.compress.timeout-hours:8}") long timeoutHours) {
        this.repository = repository;
        this.storageDir = Paths.get(storagePath).toAbsolutePath().normalize();
        this.ffmpeg = ffmpeg;
        this.maxHeight = maxHeight;
        this.crf = crf;
        this.preset = preset;
        this.keepOriginal = keepOriginal;
        this.timeoutHours = timeoutHours;
    }

    public void submit(long mediaId) {
        worker.execute(() -> compress(mediaId));
    }

    /** After a restart, pick up videos that were still being compressed. */
    @EventListener(ApplicationReadyEvent.class)
    public void resumeUnfinished() {
        for (Long id : repository.findProcessingIds()) {
            submit(id);
        }
    }

    @PreDestroy
    public void stop() {
        worker.shutdownNow(); // the status stays PROCESSING, so it restarts next time
    }

    private void compress(long mediaId) {
        String storedName = repository.findStoredName(mediaId);
        if (storedName == null) {
            return;
        }
        Path input = storageDir.resolve(storedName);
        String outputName = UUID.randomUUID() + ".mp4";
        Path temp = storageDir.resolve(outputName + ".part");
        Path output = storageDir.resolve(outputName);
        Path logFile = storageDir.resolve("ffmpeg-" + mediaId + ".log");

        try {
            if (!Files.isRegularFile(input)) {
                throw new IOException("Original file is missing: " + storedName);
            }
            int exit = runFfmpeg(input, temp, logFile);
            if (exit != 0) {
                throw new IOException("ffmpeg exited with code " + exit + " (see " + logFile.getFileName() + ")");
            }

            long before = Files.size(input);
            long after = Files.size(temp);
            if (after >= before) {
                // Already small (for example an old 720p file): keep the original.
                Files.deleteIfExists(temp);
                repository.markCompressionEnded(mediaId, "NONE");
            } else {
                Files.move(temp, output, StandardCopyOption.ATOMIC_MOVE);
                repository.markCompressed(mediaId, outputName, after);
                if (!keepOriginal) {
                    Files.deleteIfExists(input);
                }
                log.info("Drone video {} compressed: {} MB -> {} MB", mediaId, before >> 20, after >> 20);
            }
            Files.deleteIfExists(logFile);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt(); // server is stopping: leave it PROCESSING
            deleteQuietly(temp);
        } catch (Exception e) {
            log.error("Drone video {} could not be compressed", mediaId, e);
            deleteQuietly(temp);
            try {
                repository.markCompressionEnded(mediaId, "FAILED");
            } catch (RuntimeException ex) {
                log.error("Could not mark drone video {} as failed", mediaId, ex);
            }
        }
    }

    private int runFfmpeg(Path input, Path output, Path logFile) throws IOException, InterruptedException {
        List<String> cmd = new ArrayList<>();
        cmd.add(ffmpeg);
        cmd.add("-y");
        cmd.add("-nostdin");
        cmd.add("-i");
        cmd.add(input.toString());
        cmd.add("-map"); cmd.add("0:v:0");     // first video stream only; drone files carry data tracks
        cmd.add("-map"); cmd.add("0:a:0?");    // audio if present
        // Scale down to max-height, never up. -2 keeps the width even.
        cmd.add("-vf"); cmd.add("scale=-2:'min(" + maxHeight + ",ih)'");
        cmd.add("-c:v"); cmd.add("libx264");
        cmd.add("-preset"); cmd.add(preset);
        cmd.add("-crf"); cmd.add(String.valueOf(crf));
        cmd.add("-pix_fmt"); cmd.add("yuv420p");
        cmd.add("-c:a"); cmd.add("aac");
        cmd.add("-b:a"); cmd.add("128k");
        cmd.add("-movflags"); cmd.add("+faststart");
        cmd.add("-f"); cmd.add("mp4");
        cmd.add(output.toString());

        Process process = new ProcessBuilder(cmd)
            .redirectErrorStream(true)
            .redirectOutput(logFile.toFile())
            .start();
        try {
            if (!process.waitFor(timeoutHours, TimeUnit.HOURS)) {
                process.destroyForcibly();
                throw new IOException("ffmpeg timed out after " + timeoutHours + " hours");
            }
            return process.exitValue();
        } catch (InterruptedException e) {
            process.destroyForcibly();
            throw e;
        }
    }

    private static void deleteQuietly(Path path) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException ignored) {
            // nothing more to do
        }
    }
}
