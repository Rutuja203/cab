package com.cab.cabservice.service;

import com.cab.cabservice.dto.CabRequest;
import com.cab.cabservice.dto.LocationUpdate;
import com.cab.cabservice.entity.Cab;
import com.cab.cabservice.repository.CabRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CabService {

    private final CabRepository cabRepository;

    public Cab registerCab(CabRequest request) {
        if (cabRepository.existsByVehicleNumber(request.getVehicleNumber())) {
            throw new RuntimeException("Vehicle number already registered");
        }

        Cab cab = Cab.builder()
                .driverId(request.getDriverId())
                .driverName(request.getDriverName())
                .vehicleNumber(request.getVehicleNumber())
                .vehicleModel(request.getVehicleModel())
                .vehicleColor(request.getVehicleColor())
                .cabType(request.getCabType())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .available(true)
                .rating(5.0)
                .build();

        return cabRepository.save(cab);
    }

    public Cab updateLocation(Long id, LocationUpdate update) {
        Cab cab = cabRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Cab not found"));

        cab.setLatitude(update.getLatitude());
        cab.setLongitude(update.getLongitude());

        return cabRepository.save(cab);
    }

    public Cab updateAvailability(Long id, boolean available) {
        Cab cab = cabRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Cab not found"));

        cab.setAvailable(available);
        return cabRepository.save(cab);
    }

    public Cab getCabByDriverId(Long driverId) {
        return cabRepository.findByDriverId(driverId)
                .orElseThrow(() -> new RuntimeException("Cab not found for driver"));
    }

    public List<Cab> getNearbyCabs(double lat, double lng) {
        // Find cabs within 5km radius
        return cabRepository.findNearbyCabs(lat, lng, 5.0);
    }

    public List<Cab> getAllAvailableCabs() {
        return cabRepository.findByAvailableTrue();
    }
}
