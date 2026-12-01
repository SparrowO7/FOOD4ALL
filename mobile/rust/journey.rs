#![no_std]

use core::{ffi::c_void, panic::PanicInfo};

#[panic_handler]
fn panic(_: &PanicInfo<'_>) -> ! {
    loop { core::hint::spin_loop(); }
}

#[no_mangle]
pub extern "system" fn Java_org_food4all_pilot_FoodJourneyPlugin_progress(
    _: *mut c_void, _: *mut c_void, distance: f64, span: f64,
) -> f64 {
    if !distance.is_finite() || !span.is_finite() || span <= 0.0 {
        return 0.0;
    }
    (distance / span).clamp(0.0, 1.0)
}
