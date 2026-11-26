import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { EventTracker } from '../../../../experimentation/application/event-tracker';
import { IdentityAccessStore } from '../../../../identity-access/application/identity-access-store';
import { EcommerceStore } from '../../../application/ecommerce-store';
import { Coupon } from '../../../domain/model/coupon.entity';
import { CouponRedemptionPage } from './coupon-redemption-page';

describe('CouponRedemptionPage', () => {
  const track = vi.fn();
  // Price of the first coupon in the variant of the experiment with the lowest price.
  const firstCoupon = new Coupon({ id: 'cpn-5', title: '5% off', costCoins: 100, type: 'PERCENTAGE_OFF', discountPercentage: 5 });
  const store = {
    coupons: signal([firstCoupon]),
    redeemedCoupons: signal([]),
    refreshCoupons: vi.fn(() => of([firstCoupon])),
    redeemCoupon: vi.fn(() => of({})),
  };

  const create = () => {
    const fixture = TestBed.createComponent(CouponRedemptionPage);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  };

  beforeEach(() => {
    track.mockClear();
    store.refreshCoupons.mockClear();
    store.redeemCoupon.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideTranslateService(),
        { provide: EcommerceStore, useValue: store },
        { provide: IdentityAccessStore, useValue: { safeCoins: () => 130 } },
        { provide: EventTracker, useValue: { track } },
      ],
    });
  });

  it('reloads the coupons, so the price is the one of the user variant, and reports the view', () => {
    create();

    expect(store.refreshCoupons).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('coupon_viewed', { balance: 130 });
  });

  it('shows the price of the variant on the first coupon', () => {
    const { element } = create();

    expect(element.querySelector('.coupon-cost')?.textContent).toContain('100');
  });

  it('reports the redemption with the price shown and the balance before paying', () => {
    const { fixture } = create();

    fixture.componentInstance.redeem(firstCoupon);

    expect(store.redeemCoupon).toHaveBeenCalledWith('cpn-5');
    expect(track).toHaveBeenCalledWith('coupon_redeemed', { couponId: 'cpn-5', costShown: 100, balanceBefore: 130 });
  });

  it('does not redeem a coupon the user cannot afford', () => {
    const { fixture } = create();
    const expensive = new Coupon({ id: 'cpn-15', title: '15% off', costCoins: 600, type: 'PERCENTAGE_OFF', discountPercentage: 15 });

    fixture.componentInstance.redeem(expensive);

    expect(store.redeemCoupon).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalledWith('coupon_redeemed', expect.anything());
  });
});
