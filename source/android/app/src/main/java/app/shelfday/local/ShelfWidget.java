package app.shelfday.local;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.util.AtomicFile;
import android.widget.RemoteViews;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class ShelfWidget extends AppWidgetProvider {
    static void refresh(Context context) {
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            int[] ids = manager.getAppWidgetIds(new ComponentName(context, ShelfWidget.class));
            if (ids.length != 0) new ShelfWidget().onUpdate(context, manager, ids);
        } catch (RuntimeException ignored) { /* Saving inventory must succeed independently. */ }
    }

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.shelf_widget);
        String next = "No upcoming dates", list = "Open Shelfday";
        try {
            AtomicFile file = new AtomicFile(new File(context.getNoBackupFilesDir(), "products.json"));
            JSONObject shelf = new JSONObject(new String(file.readFully(), StandardCharsets.UTF_8));
            SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            String today = fmt.format(new java.util.Date()), first = "";
            JSONArray products = shelf.getJSONArray("products");
            boolean hide = shelf.optJSONObject("alerts") != null && shelf.getJSONObject("alerts").optBoolean("hideNames");
            for (int i=0; i<products.length(); i++) {
                JSONObject product = products.getJSONObject(i);
                if (product.optBoolean("archived")) continue;
                String due = product.optString("printed");
                if (!product.optString("opened").isEmpty() && product.optInt("months")>0) {
                    Calendar calendar = Calendar.getInstance(Locale.US);
                    calendar.setTime(fmt.parse(product.getString("opened")));
                    calendar.add(Calendar.MONTH, product.getInt("months"));
                    String limit = fmt.format(calendar.getTime());
                    if (due.isEmpty() || limit.compareTo(due)<0) due=limit;
                }
                if (due.compareTo(today)>=0 && (first.isEmpty() || due.compareTo(first)<0)) {
                    first=due;
                    next=(hide?"Next due":product.getString("name"))+"  ·  "+due;
                }
            }
            int count=0;
            JSONArray shopping=shelf.getJSONArray("shopping");
            for (int i=0;i<shopping.length();i++) if (!shopping.getJSONObject(i).optBoolean("checked")) count++;
            list="To buy  ·  "+count;
        } catch (Exception unavailable) { next="Open your shelf"; }
        views.setTextViewText(R.id.next_due,next);
        views.setTextViewText(R.id.to_buy,list);
        views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(context,0,
            new Intent(context, MainActivity.class),PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        manager.updateAppWidget(ids,views);
    }
}
