package com.cab.billing.kafka;

import com.cab.billing.dto.BillRequest;
import com.cab.billing.event.RideEvent;
import com.cab.billing.service.BillingService;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class RideEventConsumer {

    private final BillingService billingService;

    @KafkaListener(topics = "ride-events", groupId = "billing-group")
    public void consumeRideEvent(RideEvent event) {
        if ("COMPLETED".equals(event.getStatus())) {
            BillRequest request = new BillRequest();
            request.setRideId(event.getRideId());
            request.setCustomerId(event.getCustomerId());
            request.setDriverId(event.getDriverId());
            request.setDistance(event.getDistance());
            
            billingService.generateBill(request);
            System.out.println("Bill generated for ride: " + event.getRideId());
        }
    }
}
