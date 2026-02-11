package com.cab.rideservice.repository;

import com.cab.rideservice.entity.Ride;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RideRepository extends JpaRepository<Ride, Long> {
    List<Ride> findByCustomerId(Long customerId);

    List<Ride> findByDriverId(Long driverId);

    List<Ride> findByDriverIdAndStatus(Long driverId, Ride.RideStatus status);

    List<Ride> findByStatus(Ride.RideStatus status);
}
