package com.er.erbackend.repo;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.orm.jpa.EntityManagerFactoryInfo;
import org.springframework.stereotype.Repository;

import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.PersistenceUnit;

@Repository
public class DroneSurveyRepository {

    private NamedParameterJdbcTemplate jdbc;

    /** SWR has two databases. This always uses PostgreSQL (erpmisPU), never the DMS MySQL one. */
    @PersistenceUnit(unitName = "erpmisPU")
    public void setEntityManagerFactory(EntityManagerFactory factory) {
        this.jdbc = new NamedParameterJdbcTemplate(((EntityManagerFactoryInfo) factory).getDataSource());
    }

    /** Dates (yyyy-MM-dd, newest first) that have at least one uploaded file. */
    public List<String> findSurveyDates(String projectId) {
        return jdbc.queryForList(
            "SELECT TO_CHAR(s.survey_date, 'YYYY-MM-DD') FROM drone_survey s "
            + "WHERE s.project_id = :projectId "
            + "AND EXISTS (SELECT 1 FROM drone_survey_media m WHERE m.survey_id = s.survey_id) "
            + "GROUP BY s.survey_date ORDER BY s.survey_date DESC",
            new MapSqlParameterSource("projectId", projectId), String.class);
    }

    public List<String> findLocations(String projectId) {
        return jdbc.queryForList(
            "SELECT MIN(s.location) FROM drone_survey s "
            + "WHERE s.project_id = :projectId "
            + "AND EXISTS (SELECT 1 FROM drone_survey_media m WHERE m.survey_id = s.survey_id) "
            + "GROUP BY LOWER(s.location) ORDER BY 1",
            new MapSqlParameterSource("projectId", projectId), String.class);
    }

    /** Pass an empty location to get every location. */
    public List<Map<String, Object>> findMedia(String projectId, LocalDate surveyDate, String location) {
        return jdbc.queryForList(
            "SELECT m.media_id AS \"mediaId\", m.media_type AS \"mediaType\", "
            + "m.original_name AS \"originalName\", s.location AS \"location\", "
            + "s.survey_type AS \"surveyType\", s.remarks AS \"remarks\", "
            + "m.compress_status AS \"compressStatus\" "
            + "FROM drone_survey_media m JOIN drone_survey s ON s.survey_id = m.survey_id "
            + "WHERE s.project_id = :projectId AND s.survey_date = :surveyDate "
            + "AND (:location = '' OR LOWER(s.location) = LOWER(:location)) "
            + "ORDER BY s.location, m.media_id",
            new MapSqlParameterSource("projectId", projectId)
                .addValue("surveyDate", surveyDate)
                .addValue("location", location));
    }

    public Long insertSurvey(String projectId, String location, LocalDate surveyDate,
                             String surveyType, String remarks, String createdBy) {
        return jdbc.queryForObject(
            "INSERT INTO drone_survey (project_id, location, survey_date, survey_type, remarks, created_by) "
            + "VALUES (:projectId, :location, :surveyDate, :surveyType, :remarks, :createdBy) "
            + "RETURNING survey_id",
            new MapSqlParameterSource("projectId", projectId)
                .addValue("location", location)
                .addValue("surveyDate", surveyDate)
                .addValue("surveyType", surveyType)
                .addValue("remarks", remarks)
                .addValue("createdBy", createdBy),
            Long.class);
    }

    public boolean surveyExists(long surveyId) {
        Integer count = jdbc.queryForObject(
            "SELECT COUNT(*) FROM drone_survey WHERE survey_id = :id",
            new MapSqlParameterSource("id", surveyId), Integer.class);
        return count != null && count > 0;
    }

    public Long insertMedia(long surveyId, String mediaType, String originalName,
                            String storedName, long fileSize, String compressStatus) {
        return jdbc.queryForObject(
            "INSERT INTO drone_survey_media (survey_id, media_type, original_name, stored_name, file_size, compress_status) "
            + "VALUES (:surveyId, :mediaType, :originalName, :storedName, :fileSize, :compressStatus) "
            + "RETURNING media_id",
            new MapSqlParameterSource("surveyId", surveyId)
                .addValue("mediaType", mediaType)
                .addValue("originalName", originalName)
                .addValue("storedName", storedName)
                .addValue("fileSize", fileSize)
                .addValue("compressStatus", compressStatus),
            Long.class);
    }

    /** Null when there is no such file. */
    public String findStoredName(long mediaId) {
        List<String> names = jdbc.queryForList(
            "SELECT stored_name FROM drone_survey_media WHERE media_id = :id",
            new MapSqlParameterSource("id", mediaId), String.class);
        return names.isEmpty() ? null : names.get(0);
    }

    /** The file to play: the compressed copy when it is ready, otherwise the original. Null if no such media. */
    public String findPlayableName(long mediaId) {
        List<String> names = jdbc.queryForList(
            "SELECT CASE WHEN compress_status = 'READY' AND compressed_name IS NOT NULL "
            + "THEN compressed_name ELSE stored_name END "
            + "FROM drone_survey_media WHERE media_id = :id",
            new MapSqlParameterSource("id", mediaId), String.class);
        return names.isEmpty() ? null : names.get(0);
    }

    public List<Long> findProcessingIds() {
        return jdbc.queryForList(
            "SELECT media_id FROM drone_survey_media WHERE compress_status = 'PROCESSING' ORDER BY media_id",
            new MapSqlParameterSource(), Long.class);
    }

    public void markCompressed(long mediaId, String compressedName, long compressedSize) {
        jdbc.update(
            "UPDATE drone_survey_media SET compress_status = 'READY', compressed_name = :name, "
            + "compressed_size = :size WHERE media_id = :id",
            new MapSqlParameterSource("id", mediaId).addValue("name", compressedName).addValue("size", compressedSize));
    }

    /** status is FAILED (ffmpeg error) or NONE (compression did not make the file smaller). */
    public void markCompressionEnded(long mediaId, String status) {
        jdbc.update("UPDATE drone_survey_media SET compress_status = :status WHERE media_id = :id",
            new MapSqlParameterSource("id", mediaId).addValue("status", status));
    }
}
