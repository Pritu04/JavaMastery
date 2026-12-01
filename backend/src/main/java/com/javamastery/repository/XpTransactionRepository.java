package com.javamastery.repository;

import com.javamastery.entity.XpTransaction;
import org.springframework.data.jpa.repository.JpaRepository;

public interface XpTransactionRepository extends JpaRepository<XpTransaction, Long> {
    boolean existsByUserIdAndSourceTypeAndSourceId(Long userId, String sourceType, String sourceId);
}
