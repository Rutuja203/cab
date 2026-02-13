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
    private final org.springframework.kafka.core.KafkaTemplate<String, com.cab.billing.event.PaymentEvent> kafkaTemplate;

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

        Bill savedBill = billRepository.save(bill);
        
        // Publish payment event
        com.cab.billing.event.PaymentEvent event = com.cab.billing.event.PaymentEvent.builder()
                .billId(savedBill.getId())
                .rideId(savedBill.getRideId())
                .customerId(savedBill.getCustomerId())
                .amount(savedBill.getTotalAmount())
                .status("PAID")
                .build();
        
        kafkaTemplate.send("payment-events", event);

        return savedBill;
    }

    public List<Bill> getCustomerBills(Long customerId) {
        return billRepository.findByCustomerId(customerId);
    }
}
