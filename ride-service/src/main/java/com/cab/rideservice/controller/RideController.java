package com.cab.rideservice.controller;

import com.cab.rideservice.dto.RideRequest;
import com.cab.rideservice.entity.Ride;
import com.cab.rideservice.service.RideService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/rides")
@RequiredArgsConstructor
public class RideController {

    private final RideService rideService;

    @PostMapping("/book")
    public ResponseEntity<Ride> bookRide(@RequestBody RideRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(rideService.bookRide(request));
    }

    @PutMapping("/{id}/accept")
    public ResponseEntity<Ride> acceptRide(@PathVariable Long id, @RequestParam Long driverId,
            @RequestParam Long cabId) {
        return ResponseEntity.ok(rideService.acceptRide(id, driverId, cabId));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<Ride> updateStatus(@PathVariable Long id, @RequestParam Ride.RideStatus status) {
        return ResponseEntity.ok(rideService.updateStatus(id, status));
    }

    @GetMapping("/pending")
    public ResponseEntity<List<Ride>> getPendingRides() {
        return ResponseEntity.ok(rideService.getPendingRides());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Ride> getRide(@PathVariable Long id) {
        return ResponseEntity.ok(rideService.getRide(id));
    }

    @GetMapping("/user/{customerId}")
    public ResponseEntity<List<Ride>> getCustomerRides(@PathVariable Long customerId) {
        return ResponseEntity.ok(rideService.getCustomerRides(customerId));
    }

    @GetMapping("/driver/{driverId}")
    public ResponseEntity<List<Ride>> getDriverRides(@PathVariable Long driverId) {
        return ResponseEntity.ok(rideService.getDriverRides(driverId));
    }
}
