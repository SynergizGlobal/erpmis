package com.er.erbackend.dms.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.er.erbackend.dms.entity.ReferenceLetter;


public interface ReferenceLetterRepository extends JpaRepository<ReferenceLetter, Long> {

	List<ReferenceLetter>  findDistinctByRefLettersContainingIgnoreCase(String query);
	
	Optional<ReferenceLetter> findByRefLetters(String refLetters);
	
}
