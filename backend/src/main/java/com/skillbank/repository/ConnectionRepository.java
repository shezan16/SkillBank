package com.skillbank.repository;

import com.skillbank.entity.Connection;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.ConnectionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ConnectionRepository extends JpaRepository<Connection, Long> {

    @Query("""
            select c from Connection c
            where (c.requester.id = :a and c.addressee.id = :b)
               or (c.requester.id = :b and c.addressee.id = :a)
            """)
    Optional<Connection> findBetween(@Param("a") Long a, @Param("b") Long b);

    List<Connection> findByAddresseeIdAndStatus(Long addresseeId, ConnectionStatus status);

    List<Connection> findByRequesterIdAndStatus(Long requesterId, ConnectionStatus status);

    @Query("""
            select c from Connection c
            where c.status = 'ACCEPTED'
              and (c.requester.id = :userId or c.addressee.id = :userId)
            """)
    List<Connection> findAcceptedForUser(@Param("userId") Long userId);

    @Query("""
            select case when c.requester.id = :userId then c.addressee.id else c.requester.id end
            from Connection c
            where c.status = 'ACCEPTED'
              and (c.requester.id = :userId or c.addressee.id = :userId)
            """)
    List<Long> findAcceptedConnectionIds(@Param("userId") Long userId);

    long countByAddresseeIdAndStatus(Long addresseeId, ConnectionStatus status);

    void deleteByRequesterOrAddressee(User requester, User addressee);
}
