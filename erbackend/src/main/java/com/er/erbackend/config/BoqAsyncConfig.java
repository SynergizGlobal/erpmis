package com.er.erbackend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

import java.util.concurrent.Executor;

@Configuration
@EnableAsync
public class BoqAsyncConfig {

    /**
     * OCR is CPU and memory heavy: keep this small. One job at a time is a sensible default,
     * further requests wait in the queue.
     */
    @Bean(name = "boqExtractExecutor")
    public Executor boqExtractExecutor() {
        ThreadPoolTaskExecutor ex = new ThreadPoolTaskExecutor();
        ex.setCorePoolSize(1);
        ex.setMaxPoolSize(2);
        ex.setQueueCapacity(50);
        ex.setThreadNamePrefix("boq-extract-");
        ex.initialize();
        return ex;
    }
}
