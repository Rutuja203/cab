package com.cab.rideservice.service;

import com.cab.rideservice.client.CabClient;
import com.cab.rideservice.dto.RideRequest;
import com.cab.rideservice.entity.Ride;
import com.cab.rideservice.repository.RideRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RideService {

    private final RideRepository rideRepository;
    private final CabClient cabClient;
    private final org.springframework.kafka.core.KafkaTemplate<String, com.cab.rideservice.event.RideEvent> kafkaTemplate;

    private static final double BASE_FARE = 50.0;
    private static final double RATE_PER_KM = 12.0;

    public Ride bookRide(RideRequest request) {
        double distance = calculateDistance(
                request.getPickupLat(), request.getPickupLng(),
                request.getDropLat(), request.getDropLng());

        double fare = BASE_FARE + (distance * RATE_PER_KM);

        Ride ride = Ride.builder()
                .customerId(request.getCustomerId())
                .pickupLat(request.getPickupLat())
                .pickupLng(request.getPickupLng())
                .dropLat(request.getDropLat())
                .dropLng(request.getDropLng())
                .pickupAddress(request.getPickupAddress())
                .dropAddress(request.getDropAddress())
                .status(Ride.RideStatus.REQUESTED)
                .distance(Math.round(distance * 100.0) / 100.0)
                .fare(Math.round(fare * 100.0) / 100.0)
                .build();

        Ride savedRide = rideRepository.save(ride);
        publishEvent(savedRide);
        return savedRide;
    }

    public Ride acceptRide(Long rideId, Long driverId, Long cabId) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found"));

        if (ride.getStatus() != Ride.RideStatus.REQUESTED) {
            throw new RuntimeException("Ride is not available");
        }

        ride.setDriverId(driverId);
        ride.setCabId(cabId);
        ride.setStatus(Ride.RideStatus.ACCEPTED);

        // Mark cab as unavailable
        cabClient.updateCabStatus(cabId, false);

        Ride savedRide = rideRepository.save(ride);
        publishEvent(savedRide);
        return savedRide;
    }

    public Ride updateStatus(Long rideId, Ride.RideStatus status) {
        Ride ride = rideRepository.findById(rideId)
                .orElseThrow(() -> new RuntimeException("Ride not found"));

        ride.setStatus(status);

        if (status == Ride.RideStatus.COMPLETED) {
            ride.setEndTime(LocalDateTime.now());
            // Make cab available again
            if (ride.getCabId() != null) {
                cabClient.updateCabStatus(ride.getCabId(), true);
            }
        }

        if (status == Ride.RideStatus.CANCELLED) {
            ride.setEndTime(LocalDateTime.now());
            // Make cab available again if a driver had accepted
            if (ride.getCabId() != null) {
                cabClient.updateCabStatus(ride.getCabId(), true);
            }
            ride.setDriverId(null);
            ride.setCabId(null);
        }

        Ride savedRide = rideRepository.save(ride);
        publishEvent(savedRide);
        return savedRide;
    }

    private void publishEvent(Ride ride) {
        com.cab.rideservice.event.RideEvent event = com.cab.rideservice.event.RideEvent.builder()
                .rideId(ride.getId())
                .customerId(ride.getCustomerId())
                .driverId(ride.getDriverId())
                .cabId(ride.getCabId())
                .status(ride.getStatus().name())
                .fare(ride.getFare())
                .distance(ride.getDistance())
                .pickupAddress(ride.getPickupAddress())
                .dropAddress(ride.getDropAddress())
                .build();
        
        kafkaTemplate.send("ride-events", event);
    }

    public List<Ride> getPendingRides() {
        return rideRepository.findByStatus(Ride.RideStatus.REQUESTED);
    }

    public Ride getRide(Long id) {
        return rideRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Ride not found"));
    }

    public List<Ride> getCustomerRides(Long customerId) {
        return rideRepository.findByCustomerId(customerId);
    }

    public List<Ride> getDriverRides(Long driverId) {
        return rideRepository.findByDriverId(driverId);
    }

    /**
     * Haversine formula to calculate distance between two lat/lng points in
     * kilometers.
     */
    private double calculateDistance(double lat1, double lng1, double lat2, double lng2) {
        final double R = 6371.0; // Earth radius in km
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                        * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}
