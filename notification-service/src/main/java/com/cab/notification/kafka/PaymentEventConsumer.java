package com.cab.notification.kafka;

import com.cab.notification.dto.NotificationRequest;
import com.cab.notification.entity.Notification;
import com.cab.notification.event.PaymentEvent;
import com.cab.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class PaymentEventConsumer {

    private final NotificationService notificationService;

    @KafkaListener(topics = "payment-events", groupId = "notification-group")
    public void consumePaymentEvent(PaymentEvent event) {
        if ("PAID".equals(event.getStatus())) {
            NotificationRequest request = new NotificationRequest();
            request.setUserId(event.getCustomerId());
            request.setTitle("Payment Successful");
            request.setMessage("Payment of " + event.getAmount() + " received for Ride ID: " + event.getRideId());
            request.setType(Notification.NotificationType.PAYMENT);
            
            notificationService.sendNotification(request);
            System.out.println("Notification sent for payment event: " + event.getBillId());
        }
    }
}
