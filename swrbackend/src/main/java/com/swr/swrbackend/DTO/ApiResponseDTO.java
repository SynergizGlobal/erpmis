package com.swr.swrbackend.DTO;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
public class ApiResponseDTO<T> {
	 
    private boolean success;
    private String message;
    private T data;
 
 
    public ApiResponseDTO() {}
 
    
    public ApiResponseDTO(T data) {
        this.success = true;
        this.message = "Success";
        this.data = data;
    }
 
  
    public ApiResponseDTO(T data, String message) {
        this.success = true;
        this.message = message;
        this.data = data;
    }
 
  
    public ApiResponseDTO(String errorMessage, boolean success) {
        this.success = success;
        this.message = errorMessage;
        this.data = null;
    }
 
   
    public static <T> ApiResponseDTO<T> success(T data) {
        return new ApiResponseDTO<>(data);
    }
 
    public static <T> ApiResponseDTO<T> success(T data, String message) {
        return new ApiResponseDTO<>(data, message);
    }
 
    public static <T> ApiResponseDTO<T> error(String message) {
        return new ApiResponseDTO<>(message, false);
    }
}