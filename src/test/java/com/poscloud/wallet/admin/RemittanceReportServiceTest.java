package com.poscloud.wallet.admin;

import static com.poscloud.wallet.admin.RemittanceReportService.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.poscloud.wallet.auth.AccessService;
import com.poscloud.wallet.common.ApiException;
import java.time.*;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

class RemittanceReportServiceTest {
  private final RemittanceReportService reports =
      new RemittanceReportService(mock(JdbcTemplate.class), mock(AccessService.class));
  private final LocalDate date = LocalDate.of(2026, 12, 17);

  @Test
  void includesBothHarareDatesAcrossMonthBoundary() {
    var result = reports.report(ReportType.RBZ, PeriodType.DAY, null, date, LocalDate.of(2026, 12, 31));
    assertEquals(Instant.parse("2026-12-16T22:00:00Z"), result.from());
    assertEquals(Instant.parse("2026-12-31T22:00:00Z"), result.to());
    assertEquals(PeriodType.RANGE, result.period());
  }

  @Test
  void rejectsPartialOrReversedRanges() {
    assertThrows(ApiException.class,
        () -> reports.report(ReportType.RBZ, PeriodType.DAY, null, date, null));
    assertThrows(ApiException.class,
        () -> reports.report(ReportType.RBZ, PeriodType.DAY, null, date, date.minusDays(1)));
  }
}
