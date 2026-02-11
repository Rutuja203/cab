package com.cab.rideservice.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "cab-service")
public interface CabClient {
    @PutMapping("/api/cabs/{id}/status")
    void updateCabStatus(@PathVariable("id") Long id, @RequestParam("available") boolean available);

    @PutMapping("/api/cabs/{id}/location")
    void updateCabLocation(@PathVariable("id") Long id, @RequestParam("lat") double lat,
            @RequestParam("lng") double lng);
}
