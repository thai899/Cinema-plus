package com.cinemaplus.services;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SeatLockServiceTest {

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOps;

    @InjectMocks
    private SeatLockService seatLockService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(seatLockService, "lockTtlSeconds", 300L);
        lenient().when(redisTemplate.opsForValue()).thenReturn(valueOps);
    }

    @Test
    @DisplayName("tryLock: Khóa ghế thành công khi ghế chưa có người giữ (SET NX EX 300s)")
    void tryLock_ShouldReturnTrue_WhenSeatAvailable() {
        when(valueOps.setIfAbsent("lock:showtime:103:seat:15", "customer", Duration.ofSeconds(300)))
                .thenReturn(true);

        boolean result = seatLockService.tryLock(103L, 15L, "customer");

        assertTrue(result);
        verify(valueOps).setIfAbsent("lock:showtime:103:seat:15", "customer", Duration.ofSeconds(300));
    }

    @Test
    @DisplayName("tryLock: Từ chối khóa khi ghế đã bị người khác giữ")
    void tryLock_ShouldReturnFalse_WhenSeatAlreadyLocked() {
        when(valueOps.setIfAbsent("lock:showtime:103:seat:15", "customer", Duration.ofSeconds(300)))
                .thenReturn(false);
        when(valueOps.get("lock:showtime:103:seat:15")).thenReturn("admin");

        boolean result = seatLockService.tryLock(103L, 15L, "customer");

        assertFalse(result);
    }

    @Test
    @DisplayName("unlock: Chỉ xóa khóa khi đúng chủ sở hữu userId")
    void unlock_ShouldDeleteOnlyWhenOwnerMatches() {
        when(valueOps.get("lock:showtime:103:seat:15")).thenReturn("customer");

        assertTrue(seatLockService.unlock(103L, 15L, "customer"));
        verify(redisTemplate).delete("lock:showtime:103:seat:15");
    }

    @Test
    @DisplayName("unlock: Từ chối xóa khóa của người dùng khác")
    void unlock_ShouldDeny_WhenDifferentUser() {
        when(valueOps.get("lock:showtime:103:seat:15")).thenReturn("admin");

        assertFalse(seatLockService.unlock(103L, 15L, "customer"));
        verify(redisTemplate, never()).delete(anyString());
    }

    @Test
    @DisplayName("isLockedByUser: Xác nhận đúng lock còn hiệu lực trước thanh toán")
    void isLockedByUser_ShouldReturnTrue_WhenHeldBySameUser() {
        when(valueOps.get("lock:showtime:103:seat:15")).thenReturn("customer");
        assertTrue(seatLockService.isLockedByUser(103L, 15L, "customer"));
    }

    @Test
    @DisplayName("tryLock: Fail-open khi Redis mất kết nối để không sập luồng")
    void tryLock_ShouldFailOpen_WhenRedisThrowsException() {
        when(valueOps.setIfAbsent(anyString(), anyString(), any(Duration.class)))
                .thenThrow(new RuntimeException("Redis connection refused"));

        assertTrue(seatLockService.tryLock(103L, 15L, "customer"));
    }
}

