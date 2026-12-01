package org.food4all.pilot;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "FoodJourney")
public class FoodJourneyPlugin extends Plugin {
    private static native double progress(double distance, double span);

    @PluginMethod
    public void measure(PluginCall call) {
        try {
            System.loadLibrary("food_journey");
            JSObject result = new JSObject();
            result.put("value", progress(call.getDouble("distance", 0.0), call.getDouble("span", 1.0)));
            call.resolve(result);
        } catch (UnsatisfiedLinkError error) {
            call.reject("Rust journey library unavailable");
        }
    }
}
