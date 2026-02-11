package com.cab.billing.dto;

import lombok.Data;

@Data
public class BillRequest {
    private Long rideId;
    private Long customerId;
    private Long driverId;
    private Double distance;
    private Double duration; // in minutes
}
