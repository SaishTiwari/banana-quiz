package com.bananaquiz.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class SecurityConfig implements WebMvcConfigurer {

    // React routes are public shells; the underlying quiz APIs still require authentication.
    private static final String[] SPA_ROUTES = {
            "/", "/login", "/register", "/dashboard", "/quiz",
            "/profile", "/journey", "/daily", "/battle"
    };

    @Override
    public void addViewControllers(ViewControllerRegistry registry) {
        for (String path : SPA_ROUTES) {
            registry.addViewController(path).setViewName("forward:/index.html");
        }
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration
    ) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {
        http
                .csrf(csrf -> csrf.csrfTokenRepository(
                        CookieCsrfTokenRepository.withHttpOnlyFalse()
                ))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.GET, SPA_ROUTES).permitAll()
                        .requestMatchers(HttpMethod.HEAD, SPA_ROUTES).permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/index.html", "/assets/**", "/favicon.svg").permitAll()
                        .requestMatchers(HttpMethod.HEAD,
                                "/index.html", "/assets/**", "/favicon.svg").permitAll()
                        .requestMatchers(
                                "/api/health",
                                "/api/auth/csrf",
                                "/api/auth/register",
                                "/api/auth/login",
                                "/error"
                        ).permitAll()
                        .anyRequest().authenticated()
                )
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint((request, response, authException) -> {
                            response.sendError(HttpStatus.UNAUTHORIZED.value());
                        })
                )
                .formLogin(form -> form.disable());

        return http.build();
    }
}
