package com.cab.rideservice.dto;

import lombok.Data;

@Data
public class RideRequest {
    private Long customerId;
    private Double pickupLat;
    private Double pickupLng;
    private Double dropLat;
    private Double dropLng;
    private String pickupAddress;
    private String dropAddress;
}
