package com.cab.cabservice.dto;

import com.cab.cabservice.entity.Cab;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class CabRequest {
    @NotNull(message = "Driver ID is required")
    private Long driverId;

    private String driverName;

    @NotBlank(message = "Vehicle number is required")
    private String vehicleNumber;

    private String vehicleModel;
    private String vehicleColor;

    @NotNull(message = "Cab type is required")
    private Cab.CabType cabType;

    @NotNull(message = "Latitude is required")
    private Double latitude;

    @NotNull(message = "Longitude is required")
    private Double longitude;
}
