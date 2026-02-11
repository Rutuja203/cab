package com.cab.billing.controller;

import com.cab.billing.dto.BillRequest;
import com.cab.billing.entity.Bill;
import com.cab.billing.service.BillingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/billing")
@RequiredArgsConstructor
public class BillingController {

    private final BillingService billingService;

    @PostMapping("/calculate")
    public ResponseEntity<Bill> generateBill(@RequestBody BillRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(billingService.generateBill(request));
    }

    @GetMapping("/{rideId}")
    public ResponseEntity<Bill> getBill(@PathVariable Long rideId) {
        return ResponseEntity.ok(billingService.getBillByRideId(rideId));
    }

    @PutMapping("/{id}/pay")
    public ResponseEntity<Bill> payBill(@PathVariable Long id) {
        return ResponseEntity.ok(billingService.payBill(id));
    }

    @GetMapping("/user/{customerId}")
    public ResponseEntity<List<Bill>> getCustomerBills(@PathVariable Long customerId) {
        return ResponseEntity.ok(billingService.getCustomerBills(customerId));
    }
}
