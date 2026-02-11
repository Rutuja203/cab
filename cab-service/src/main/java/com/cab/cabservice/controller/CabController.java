package com.cab.cabservice.controller;

import com.cab.cabservice.dto.CabRequest;
import com.cab.cabservice.dto.LocationUpdate;
import com.cab.cabservice.entity.Cab;
import com.cab.cabservice.service.CabService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/cabs")
@RequiredArgsConstructor
public class CabController {

    private final CabService cabService;

    @PostMapping("/register")
    public ResponseEntity<?> registerCab(@Valid @RequestBody CabRequest request) {
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(cabService.registerCab(request));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{id}/location")
    public ResponseEntity<Cab> updateLocation(@PathVariable Long id, @RequestBody LocationUpdate update) {
        return ResponseEntity.ok(cabService.updateLocation(id, update));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<Cab> updateStatus(@PathVariable Long id, @RequestParam boolean available) {
        return ResponseEntity.ok(cabService.updateAvailability(id, available));
    }

    @GetMapping("/driver/{driverId}")
    public ResponseEntity<?> getCabByDriver(@PathVariable Long driverId) {
        try {
            return ResponseEntity.ok(cabService.getCabByDriverId(driverId));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/nearby")
    public ResponseEntity<List<Cab>> getNearbyCabs(@RequestParam double lat, @RequestParam double lng) {
        return ResponseEntity.ok(cabService.getNearbyCabs(lat, lng));
    }

    @GetMapping("/available")
    public ResponseEntity<List<Cab>> getAvailableCabs() {
        return ResponseEntity.ok(cabService.getAllAvailableCabs());
    }
}
