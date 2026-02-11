package com.cab.cabservice.repository;

import com.cab.cabservice.entity.Cab;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CabRepository extends JpaRepository<Cab, Long> {
    Optional<Cab> findByDriverId(Long driverId);

    List<Cab> findByAvailableTrue();

    boolean existsByVehicleNumber(String vehicleNumber);

    @Query("SELECT c FROM Cab c WHERE c.available = true AND " +
            "(6371 * acos(cos(radians(:lat)) * cos(radians(c.latitude)) * " +
            "cos(radians(c.longitude) - radians(:lng)) + sin(radians(:lat)) * " +
            "sin(radians(c.latitude)))) <= :radius")
    List<Cab> findNearbyCabs(@Param("lat") double lat,
            @Param("lng") double lng,
            @Param("radius") double radius);
}
