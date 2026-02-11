package com.cab.billing.repository;

import com.cab.billing.entity.Bill;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface BillRepository extends JpaRepository<Bill, Long> {
    Optional<Bill> findByRideId(Long rideId);

    List<Bill> findByCustomerId(Long customerId);
}
