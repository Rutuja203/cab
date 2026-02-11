package com.cab.billing.service;

import com.cab.billing.dto.BillRequest;
import com.cab.billing.entity.Bill;
import com.cab.billing.repository.BillRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BillingService {

    private final BillRepository billRepository;

    private static final double BASE_FARE = 50.0;
    private static final double RATE_PER_KM = 12.0;

    public Bill generateBill(BillRequest request) {
        double distanceFare = request.getDistance() * RATE_PER_KM;
        double totalAmount = BASE_FARE + distanceFare;

        Bill bill = Bill.builder()
                .rideId(request.getRideId())
                .customerId(request.getCustomerId())
                .driverId(request.getDriverId())
                .baseFare(BASE_FARE)
                .distanceCharge(distanceFare)
                .timeCharge(0.0) // simplified
                .surgeFactor(1.0) // simplified
                .totalAmount(totalAmount)
                .paymentStatus(Bill.PaymentStatus.PENDING)
                .build();

        return billRepository.save(bill);
    }

    public Bill getBillByRideId(Long rideId) {
        return billRepository.findByRideId(rideId)
                .orElseThrow(() -> new RuntimeException("Bill not found"));
    }

    public Bill payBill(Long id) {
        Bill bill = billRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Bill not found"));

        bill.setPaymentStatus(Bill.PaymentStatus.PAID);
        bill.setPaymentMethod("CREDIT_CARD"); // simplified

        return billRepository.save(bill);
    }

    public List<Bill> getCustomerBills(Long customerId) {
        return billRepository.findByCustomerId(customerId);
    }
}
