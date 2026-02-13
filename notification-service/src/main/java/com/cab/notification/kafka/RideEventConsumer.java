package com.cab.notification.kafka;

import com.cab.notification.dto.NotificationRequest;
import com.cab.notification.entity.Notification;
import com.cab.notification.event.RideEvent;
import com.cab.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class RideEventConsumer {

    private final NotificationService notificationService;

    @KafkaListener(topics = "ride-events", groupId = "notification-group")
    public void consumeRideEvent(RideEvent event) {
        NotificationRequest request = new NotificationRequest();
        request.setUserId(event.getCustomerId());
        request.setType(Notification.NotificationType.RIDE_UPDATE);
        
        switch (event.getStatus()) {
            case "REQUESTED":
                request.setTitle("Ride Requested");
                request.setMessage("Looking for nearby drivers...");
                break;
            case "ACCEPTED":
                request.setTitle("Driver Found!");
                request.setMessage("Driver is on the way. Cab ID: " + event.getCabId());
                break;
            case "COMPLETED":
                request.setTitle("Ride Completed");
                request.setMessage("You have arrived at your destination. Total fare: " + event.getFare());
                break;
            case "CANCELLED":
                request.setTitle("Ride Cancelled");
                request.setMessage("Your ride has been cancelled.");
                break;
            default:
                return; // Ignore other statuses
        }
        
        notificationService.sendNotification(request);
        System.out.println("Notification sent for ride event: " + event.getStatus());
    }
}
