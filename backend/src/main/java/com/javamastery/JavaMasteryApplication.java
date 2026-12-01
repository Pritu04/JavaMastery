package com.javamastery;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class JavaMasteryApplication {
    public static void main(String[] args) {
        SpringApplication.run(JavaMasteryApplication.class, args);
    }
}
