package com.salgoudfb.tutu.tv;

// Only accept explicit private IPv4 addresses. No DNS, paths, credentials or schemes.
final class Host {
    static String parse(String value) {
        String[] parts = value.trim().split(":", -1);
        String[] ip = parts[0].split("\\.", -1);
        if (parts.length > 2 || ip.length != 4) return null;
        for (String n : ip) {
            if (!n.matches("0|[1-9][0-9]{0,2}") || Integer.parseInt(n) > 255) return null;
        }
        int a = Integer.parseInt(ip[0]), b = Integer.parseInt(ip[1]);
        if (!(a == 10 || (a == 172 && b >= 16 && b <= 31) || (a == 192 && b == 168))) return null;
        String port = parts.length == 1 ? "8090" : parts[1];
        if (!port.matches("[1-9][0-9]{0,4}") || Integer.parseInt(port) > 65535) return null;
        return parts[0] + (port.equals("80") ? "" : ":" + port);
    }
}
