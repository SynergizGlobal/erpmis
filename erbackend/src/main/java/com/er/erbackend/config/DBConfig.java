package com.er.erbackend.config;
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
    basePackages = {"com.er.erbackend.repo", "com.er.erbackend.rfi.repository",
                    "com.er.erbackend.rdso.repository"},
    entityManagerFactoryRef = "erpmisEntityManagerFactory",
    transactionManagerRef = "erpmisTransactionManager"
)
public class DBConfig {
 
   
    static {
        TimeZone.setDefault(TimeZone.getTimeZone("Asia/Kolkata"));
    }
   
   
   
    @Value("${erpmis.datasource.jdbcUrl}")
    private String jdbcUrl;
 
    @Value("${erpmis.datasource.username}")
    private String username;
 
    @Value("${erpmis.datasource.password}")
    private String password;
 
    @Value("${erpmis.datasource.driver-class-name}")
    private String driverClassName;
 
 
    @Primary
    @Bean(name = "erpmisDataSource")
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
        ds.setPoolName("erpmis-hikari");
        ds.setConnectionInitSql("SET search_path TO dbo, public");   // tables live in schema dbo
        return ds;
    }
 
    @Bean
    public JdbcTemplate jdbcTemplate(
            @Qualifier("erpmisDataSource") DataSource dataSource) {
        return new JdbcTemplate(dataSource);
    }
 
    @Primary
    @Bean(name = "erpmisEntityManagerFactory")
    public LocalContainerEntityManagerFactoryBean entityManagerFactory(
            EntityManagerFactoryBuilder builder,
            @Qualifier("erpmisDataSource") DataSource dataSource) {
 
        Map<String, Object> properties = new HashMap<>();
        properties.put("hibernate.hbm2ddl.auto", "none");
        properties.put("hibernate.dialect", "org.hibernate.dialect.PostgreSQLDialect");
       
        return builder
                .dataSource(dataSource)
                .packages("com.er.erbackend.entity", "com.er.erbackend.rfi.entity",
                          "com.er.erbackend.rdso.entity")
                .persistenceUnit("erpmisPU")
                .properties(properties) 
                .build();
    }
 
    @Primary
    @Bean(name = "erpmisTransactionManager")
    public PlatformTransactionManager transactionManager(
            @Qualifier("erpmisEntityManagerFactory") EntityManagerFactory entityManagerFactory) {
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
