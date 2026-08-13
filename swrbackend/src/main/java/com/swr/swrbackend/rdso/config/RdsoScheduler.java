package com.swr.swrbackend.rdso.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import com.swr.swrbackend.rdso.service.RdsoCrawlerService;

@Component
@EnableScheduling
public class RdsoScheduler {
    private final RdsoCrawlerService crawler;
    private final boolean enabled;
    public RdsoScheduler(RdsoCrawlerService crawler, @Value("${rdso.crawler.enabled:false}") boolean enabled) {
        this.crawler = crawler; this.enabled = enabled;
    }
    @Scheduled(fixedDelayString = "${rdso.crawler.fixed-delay-ms:259200000}", initialDelayString = "${rdso.crawler.initial-delay-ms:60000}")
    public void scheduledCrawl() {
        if (!enabled) return;
        try { crawler.execute(crawler.queue("SYSTEM", "SCHEDULED")); } catch (IllegalStateException ignored) { }
    }
}
