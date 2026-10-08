package com.swr.swrbackend.config;
import java.util.HashMap;
import java.util.Map;
import java.util.TimeZone;
 
import javax.sql.DataSource;
 
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.jdbc.DataSourceBuilder;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.boot.orm.jpa.EntityManagerFactoryBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.orm.jpa.JpaTransactionManager;
import org.springframework.orm.jpa.LocalContainerEntityManagerFactoryBean;
import org.springframework.orm.jpa.vendor.HibernateJpaVendorAdapter;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import jakarta.persistence.EntityManagerFactory;
 
 
@Configuration
@EnableTransactionManagement
@EnableJpaRepositories(
    basePackages = {"com.swr.swrbackend.repo", "com.swr.swrbackend.rfi.repository",
                    "com.swr.swrbackend.rdso.repository"},
    entityManagerFactoryRef = "swrpmisEntityManagerFactory",
    transactionManagerRef = "swrpmisTransactionManager"
)
public class DBConfig {
 
   
    static {
        TimeZone.setDefault(TimeZone.getTimeZone("Asia/Kolkata"));
    }
   
   
   
    @Value("${swrpmis.datasource.jdbcUrl}")
    private String jdbcUrl;
 
    @Value("${swrpmis.datasource.username}")
    private String username;
 
    @Value("${swrpmis.datasource.password}")
    private String password;
 
    @Value("${swrpmis.datasource.driver-class-name}")
    private String driverClassName;
 
 
    @Primary
    @Bean(name = "swrpmisDataSource")
    public DataSource dataSource() {
        HikariDataSource ds = DataSourceBuilder.create()
                .url(jdbcUrl)
                .username(username)
                .password(password)
                .driverClassName(driverClassName)
                .type(HikariDataSource.class)
                .build();
        // The RDSO crawler runs a pool of file-download workers
        // (rdso.crawler.file-workers, currently 13) that each hold a connection
        // only for the brief save between long network waits. This used to be
        // set to exactly 13 - the same as the worker count - on the theory that
        // each worker only holds a connection briefly, so headroom wasn't
        // needed. Confirmed wrong in production (2026-09-30): the moment RDSO
        // gets slow/flaky, the outage guard's pause-then-retry-together pattern
        // makes it common for a meaningful fraction of the 13 workers to want a
        // connection at the same instant, and with the pool sized at exactly 13
        // that leaves *zero* left over for anything else - the crawler status
        // page, the catalog view, every other feature in this application - all
        // blocked for up to 30s (Hikari's own connection-acquire timeout) until
        // one frees up. Observed directly: "total=13, active=13, idle=0,
        // waiting=4" while a plain status-check request timed out. Sized with
        // real headroom now, not equal to the worker count - keep it at least
        // file-workers + ~10 if file-workers is ever changed again.
        ds.setMaximumPoolSize(23);
        ds.setPoolName("swrpmis-hikari");
        return ds;
    }
 
    @Bean
    public JdbcTemplate jdbcTemplate(
            @Qualifier("swrpmisDataSource") DataSource dataSource) {
        return new JdbcTemplate(dataSource);
    }
 
    @Primary
    @Bean(name = "swrpmisEntityManagerFactory")
    public LocalContainerEntityManagerFactoryBean entityManagerFactory(
            EntityManagerFactoryBuilder builder,
            @Qualifier("swrpmisDataSource") DataSource dataSource) {
 
        Map<String, Object> properties = new HashMap<>();
        properties.put("hibernate.hbm2ddl.auto", "none");
        properties.put("hibernate.dialect", "org.hibernate.dialect.PostgreSQLDialect");
       
        return builder
                .dataSource(dataSource)
                .packages("com.swr.swrbackend.entity", "com.swr.swrbackend.rfi.entity",
                          "com.swr.swrbackend.rdso.entity")
                .persistenceUnit("swrpmisPU")
                .properties(properties) 
                .build();
    }
 
    @Primary
    @Bean(name = "swrpmisTransactionManager")
    public PlatformTransactionManager transactionManager(
            @Qualifier("swrpmisEntityManagerFactory") EntityManagerFactory entityManagerFactory) {
        return new JpaTransactionManager(entityManagerFactory);
    }
   
    @Bean
    public EntityManagerFactoryBuilder entityManagerFactoryBuilder() {
        return new EntityManagerFactoryBuilder(
                new HibernateJpaVendorAdapter(),
                new HashMap<>(),
                null
        );
    }
 
}
