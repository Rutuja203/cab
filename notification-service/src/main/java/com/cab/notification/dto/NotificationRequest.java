package com.cab.notification.dto;

import com.cab.notification.entity.Notification;
import lombok.Data;

@Data
public class NotificationRequest {
    private Long userId;
    private String title;
    private String message;
    private Notification.NotificationType type;
}
