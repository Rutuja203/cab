package com.cab.rideservice.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "rides")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ride {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long customerId;

    private Long driverId;
    private Long cabId;

    @Column(nullable = false)
    private Double pickupLat;
    @Column(nullable = false)
    private Double pickupLng;

    @Column(nullable = false)
    private Double dropLat;
    @Column(nullable = false)
    private Double dropLng;

    private String pickupAddress;
    private String dropAddress;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RideStatus status;

    private Double fare;
    private Double distance;

    private LocalDateTime startTime;
    private LocalDateTime endTime;

    @PrePersist
    protected void onCreate() {
        if (status == null)
            status = RideStatus.REQUESTED;
        startTime = LocalDateTime.now();
    }

    public enum RideStatus {
        REQUESTED, ACCEPTED, DRIVER_EN_ROUTE, ARRIVED, ON_TRIP, COMPLETED, CANCELLED
    }
}
