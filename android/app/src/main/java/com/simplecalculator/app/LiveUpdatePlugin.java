package com.simplecalculator.app;

import android.app.Activity;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@CapacitorPlugin(name = "LiveUpdate")
public class LiveUpdatePlugin extends Plugin {

    private static final String ALLOWED_PREFIX =
        "https://github.com/mdkhalilurrahaman526/Simple-Calculator/";
    private static final String BUNDLES_DIR = "ota_bundles";
    private static final String LIVE_PREFS = "LiveUpdatePrefs";
    private static final String KEY_ACTIVE_BUILD = "activeBuildNumber";
    private static final int MAX_REDIRECTS = 6;
    private static final long MAX_ZIP_BYTES = 25L * 1024L * 1024L;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void getActiveBuild(PluginCall call) {
        SharedPreferences capPrefs = getContext().getSharedPreferences(
            com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME,
            Activity.MODE_PRIVATE
        );
        String capPath = capPrefs.getString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, null);

        int activeBuild = 0;
        boolean isLive = false;

        if (capPath != null && !capPath.isEmpty()) {
            File dir = new File(capPath);
            if (dir.isDirectory() && new File(dir, "index.html").isFile()) {
                isLive = true;
                Matcher m = Pattern.compile("build_(\\d+)$").matcher(dir.getName());
                if (m.find()) {
                    try {
                        activeBuild = Integer.parseInt(m.group(1));
                    } catch (NumberFormatException ignored) {
                        activeBuild = 0;
                    }
                }
            }
        }

        if (!isLive) {
            SharedPreferences livePrefs = getContext().getSharedPreferences(
                LIVE_PREFS,
                Activity.MODE_PRIVATE
            );
            activeBuild = livePrefs.getInt(KEY_ACTIVE_BUILD, 0);
        }

        JSObject ret = new JSObject();
        ret.put("buildNumber", activeBuild);
        ret.put("isLiveBundle", isLive);
        call.resolve(ret);
    }

    @PluginMethod
    public void applyUpdate(PluginCall call) {
        String bundleUrl = call.getString("bundleUrl");
        Integer buildObj = call.getInt("buildNumber");

        if (bundleUrl == null || !bundleUrl.startsWith(ALLOWED_PREFIX)) {
            call.reject("Invalid update source URL.");
            return;
        }
        if (buildObj == null || buildObj <= 0) {
            call.reject("Invalid build number.");
            return;
        }

        final int buildNumber = buildObj;
        executor.execute(() -> {
            File zipFile = new File(getContext().getCacheDir(), "ota_bundle_" + buildNumber + ".zip");
            File bundlesRoot = new File(getContext().getFilesDir(), BUNDLES_DIR);
            File stagingDir = new File(bundlesRoot, "build_" + buildNumber + "_tmp");
            File targetDir = new File(bundlesRoot, "build_" + buildNumber);

            try {
                if (!bundlesRoot.exists() && !bundlesRoot.mkdirs()) {
                    throw new IOException("Could not create update directory.");
                }

                deleteRecursively(stagingDir);
                if (!stagingDir.mkdirs()) {
                    throw new IOException("Could not prepare staging directory.");
                }

                downloadWithRedirects(bundleUrl, zipFile);
                unzipSafely(zipFile, stagingDir);

                File indexHtml = new File(stagingDir, "index.html");
                if (!indexHtml.isFile() || indexHtml.length() == 0) {
                    throw new IOException("Downloaded bundle is missing index.html.");
                }

                deleteRecursively(targetDir);
                if (!stagingDir.renameTo(targetDir)) {
                    throw new IOException("Could not activate downloaded bundle.");
                }

                cleanupOldBundles(bundlesRoot, targetDir.getName());
                if (zipFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    zipFile.delete();
                }

                final String finalPath = targetDir.getAbsolutePath();

                SharedPreferences capPrefs = getContext().getSharedPreferences(
                    com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME,
                    Activity.MODE_PRIVATE
                );
                capPrefs.edit().putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, finalPath).apply();

                SharedPreferences livePrefs = getContext().getSharedPreferences(
                    LIVE_PREFS,
                    Activity.MODE_PRIVATE
                );
                livePrefs.edit().putInt(KEY_ACTIVE_BUILD, buildNumber).apply();

                JSObject ret = new JSObject();
                ret.put("applied", true);
                ret.put("buildNumber", buildNumber);
                call.resolve(ret);

                Activity activity = getActivity();
                if (activity != null) {
                    activity.runOnUiThread(() -> bridge.setServerBasePath(finalPath));
                } else {
                    bridge.setServerBasePath(finalPath);
                }
            } catch (Exception ex) {
                deleteRecursively(stagingDir);
                if (zipFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    zipFile.delete();
                }
                call.reject("In-app update failed: " + ex.getMessage());
            }
        });
    }

    private static void downloadWithRedirects(String initialUrl, File outFile) throws IOException {
        String currentUrl = initialUrl;
        HttpURLConnection conn = null;

        for (int hops = 0; hops < MAX_REDIRECTS; hops++) {
            URL url = new URL(currentUrl);
            if (!"https".equalsIgnoreCase(url.getProtocol())) {
                throw new SecurityException("Only HTTPS update downloads are allowed.");
            }
            conn = (HttpURLConnection) url.openConnection();
            conn.setInstanceFollowRedirects(false);
            conn.setConnectTimeout(15000);
            conn.setReadTimeout(30000);
            conn.setRequestProperty("Accept", "application/octet-stream");
            conn.connect();

            int code = conn.getResponseCode();
            if (code == HttpURLConnection.HTTP_MOVED_PERM
                || code == HttpURLConnection.HTTP_MOVED_TEMP
                || code == HttpURLConnection.HTTP_SEE_OTHER
                || code == 307
                || code == 308) {
                String location = conn.getHeaderField("Location");
                conn.disconnect();
                if (location == null || location.isEmpty()) {
                    throw new IOException("Empty redirect location.");
                }
                currentUrl = new URL(url, location).toString();
                continue;
            }

            if (code != HttpURLConnection.HTTP_OK) {
                conn.disconnect();
                throw new IOException("HTTP " + code + " while fetching update.");
            }

            try (InputStream in = new BufferedInputStream(conn.getInputStream());
                 FileOutputStream out = new FileOutputStream(outFile)) {
                byte[] buffer = new byte[8192];
                long total = 0;
                int read;
                while ((read = in.read(buffer)) != -1) {
                    total += read;
                    if (total > MAX_ZIP_BYTES) {
                        throw new IOException("Update package exceeded maximum allowed size.");
                    }
                    out.write(buffer, 0, read);
                }
            } finally {
                conn.disconnect();
            }
            return;
        }

        throw new IOException("Too many redirects while downloading update.");
    }

    private static void unzipSafely(File zipFile, File destDir) throws IOException {
        String canonicalDest = destDir.getCanonicalPath() + File.separator;
        byte[] buffer = new byte[8192];
        long totalUnzipped = 0;

        try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new FileInputStream(zipFile)))) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                File outFile = new File(destDir, entry.getName());
                String canonicalOut = outFile.getCanonicalPath();
                if (!canonicalOut.startsWith(canonicalDest) && !canonicalOut.equals(destDir.getCanonicalPath())) {
                    throw new SecurityException("Blocked unsafe archive path: " + entry.getName());
                }

                if (entry.isDirectory()) {
                    if (!outFile.exists() && !outFile.mkdirs()) {
                        throw new IOException("Failed to create directory: " + entry.getName());
                    }
                } else {
                    File parent = outFile.getParentFile();
                    if (parent != null && !parent.exists() && !parent.mkdirs()) {
                        throw new IOException("Failed to create parent directory.");
                    }
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        int count;
                        while ((count = zis.read(buffer)) != -1) {
                            totalUnzipped += count;
                            if (totalUnzipped > MAX_ZIP_BYTES * 2L) {
                                throw new IOException("Uncompressed bundle exceeded size limit.");
                            }
                            fos.write(buffer, 0, count);
                        }
                    }
                }
                zis.closeEntry();
            }
        }
    }

    private static void cleanupOldBundles(File bundlesRoot, String keepName) {
        File[] children = bundlesRoot.listFiles();
        if (children == null) return;
        for (File child : children) {
            if (!child.getName().equals(keepName)) {
                deleteRecursively(child);
            }
        }
    }

    private static void deleteRecursively(File target) {
        if (target == null || !target.exists()) return;
        if (target.isDirectory()) {
            File[] children = target.listFiles();
            if (children != null) {
                for (File child : children) {
                    deleteRecursively(child);
                }
            }
        }
        //noinspection ResultOfMethodCallIgnored
        target.delete();
    }
}
