package com.cab.cabservice.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "cabs")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Cab {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "driver_id", nullable = false)
    private Long driverId;

    @Column(name = "driver_name")
    private String driverName;

    @Column(name = "vehicle_number", nullable = false, unique = true)
    private String vehicleNumber;

    @Column(name = "vehicle_model")
    private String vehicleModel;

    @Column(name = "vehicle_color")
    private String vehicleColor;

    @Enumerated(EnumType.STRING)
    @Column(name = "cab_type", nullable = false)
    private CabType cabType;

    @Column(nullable = false)
    private Double latitude;

    @Column(nullable = false)
    private Double longitude;

    @Column(nullable = false)
    private Boolean available;

    @Column(columnDefinition = "DOUBLE DEFAULT 5.0")
    private Double rating;

    public enum CabType {
        SEDAN, SUV, HATCHBACK, AUTO
    }
}
