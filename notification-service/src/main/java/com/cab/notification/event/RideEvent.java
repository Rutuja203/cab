package com.cab.notification.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class RideEvent {
    private Long rideId;
    private Long customerId;
    private Long driverId;
    private Long cabId;
    private String status;
    private Double fare;
    private Double distance;
    private String pickupAddress;
    private String dropAddress;
}
