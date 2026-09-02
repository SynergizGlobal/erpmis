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
        // The RDSO crawler runs a pool of file-download workers that each hold a
        // connection only for the brief save between long network waits; give
        // the pool enough headroom that a crawl can't starve normal app traffic.
        ds.setMaximumPoolSize(20);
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
