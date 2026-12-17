package com.poscloud.wallet.remittance;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.poscloud.wallet.auth.AccessService;
import com.poscloud.wallet.auth.User;
import com.poscloud.wallet.common.ApiException;
import com.poscloud.wallet.common.Types.*;
import com.poscloud.wallet.currency.Currency;
import com.poscloud.wallet.currency.CurrencyRepository;
import com.poscloud.wallet.fee.FeeService;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.*;

class RemittancePricingTest {
  private final AccessService access = mock(AccessService.class);
  private final CurrencyRepository currencies = mock(CurrencyRepository.class);
  private final ExchangeRateService rates = mock(ExchangeRateService.class);
  private final FeeService fees = mock(FeeService.class);
  private final RemittanceService service =
      new RemittanceService(null, currencies, null, null, null, null, null, null, fees, access, rates, null);

  @BeforeEach
  void setup() {
    var admin = new User();
    admin.setRole(Role.SUPER_ADMIN);
    when(access.current()).thenReturn(admin);
    for (String code : new String[] {"USD", "BWP"}) {
      var currency = new Currency();
      currency.setCode(code);
      currency.setStatus(Status.ACTIVE);
      currency.setDecimalPlaces(2);
      when(currencies.findByCode(code)).thenReturn(Optional.of(currency));
    }
    when(rates.rate("USD", "BWP")).thenReturn(new BigDecimal("13.50"));
  }

  private RemittanceService.Quote quote(String charge) {
    return service.quote(new RemittanceService.Send(
        "USD", "BWP", new BigDecimal("50"), charge == null ? null : new BigDecimal(charge),
        "Sender", "1111111", "A", "Recipient", "2222222", "B", "Test", "Test", null));
  }

  @Test
  void chargesAreIncludedAndOnlyNetIsConverted() {
    var q = quote("2");
    assertEquals(new BigDecimal("50.00"), q.totalToCollect());
    assertEquals(new BigDecimal("48.00"), q.sendAmount());
    assertEquals(new BigDecimal("648.00"), q.recipientReceives());
    assertEquals(new BigDecimal("675.00"), quote("0").recipientReceives());
  }

  @Test
  void automaticChargeUsesGrossAndIsDeductedOnce() {
    when(fees.calculateFee(eq("REMITTANCE_SEND"), isNull(), isNull(), any(), eq(new BigDecimal("50.00"))))
        .thenReturn(new BigDecimal("2.00"));
    assertEquals(new BigDecimal("648.00"), quote(null).recipientReceives());
  }

  @Test
  void rejectsChargesLeavingNoPayout() {
    assertThrows(ApiException.class, () -> quote("50"));
    assertThrows(ApiException.class, () -> quote("51"));
  }
}
