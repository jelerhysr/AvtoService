package com.autoservice.repository;

import com.autoservice.model.UsedPart;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UsedPartRepository extends JpaRepository<UsedPart, UsedPart.UsedPartId> {
}

