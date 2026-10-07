package com.poscloud.wallet.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.poscloud.wallet.audit.AuditService;
import com.poscloud.wallet.auth.AccessService;
import com.poscloud.wallet.common.ApiException;
import com.poscloud.wallet.common.Types.Permission;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;

@ExtendWith(MockitoExtension.class)
class ExpenseServiceTest {
  @Mock private JdbcTemplate jdbc;
  @Mock private AccessService access;
  @Mock private AuditService audit;

  @Test
  void reportsMonthlyTotalsSeparatelyByCurrency() {
    when(jdbc.queryForList(anyString(), any(Object[].class)))
        .thenReturn(
            List.of(
                Map.of(
                    "expense_month", 1,
                    "currency", "USD",
                    "expense_count", 3L,
                    "total_amount", new BigDecimal("125.5000")),
                Map.of(
                    "expense_month", 1,
                    "currency", "ZWG",
                    "expense_count", 2L,
                    "total_amount", new BigDecimal("800.0000")),
                Map.of(
                    "expense_month", 2,
                    "currency", "USD",
                    "expense_count", 1L,
                    "total_amount", new BigDecimal("10.0000"))));

    var report = new ExpenseService(jdbc, access, audit).monthlyReport(2026);

    assertThat(report.year()).isEqualTo(2026);
    assertThat(report.totals())
        .containsExactly(
            new ExpenseService.MonthlyTotal("2026-01", "USD", 3, new BigDecimal("125.5000")),
            new ExpenseService.MonthlyTotal("2026-01", "ZWG", 2, new BigDecimal("800.0000")),
            new ExpenseService.MonthlyTotal("2026-02", "USD", 1, new BigDecimal("10.0000")));
    verify(access).requireStaff();
    verify(access).requirePermission(Permission.EXPENSES_MANAGE);
    verify(jdbc)
        .queryForList(
            anyString(),
            org.mockito.AdditionalMatchers.aryEq(
                new Object[] {LocalDate.of(2026, 1, 1), LocalDate.of(2027, 1, 1)}));
  }

  @Test
  void rejectsAnInvalidReportYear() {
    org.junit.jupiter.api.Assertions.assertThrows(
        ApiException.class,
        () -> new ExpenseService(jdbc, access, audit).monthlyReport(1999));
  }
}
