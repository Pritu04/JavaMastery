package com.javamastery.controller;

import com.javamastery.entity.Course;
import com.javamastery.repository.UserRepository;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CourseController {

    private final EntityManager entityManager;

    @GetMapping("/courses")
    public ResponseEntity<List<Course>> getCourses() {
        List<Course> courses = entityManager
                .createQuery("SELECT c FROM Course c ORDER BY c.displayOrder ASC", Course.class)
                .getResultList();
        return ResponseEntity.ok(courses);
    }

    @GetMapping("/topics")
    public ResponseEntity<?> getTopics() {
        var topics = entityManager
                .createQuery("SELECT t FROM Topic t ORDER BY t.displayOrder ASC", com.javamastery.entity.Topic.class)
                .getResultList();
        return ResponseEntity.ok(topics);
    }
}
