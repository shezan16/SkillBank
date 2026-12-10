package com.skillbank.service;

import com.skillbank.exception.ApiException;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final Map<String, String> ALLOWED = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp",
            "image/gif", ".gif"
    );
    private static final long MAX_BYTES = 5L * 1024 * 1024;

    private final Path root;

    public FileStorageService(@Value("${app.upload-dir}") String uploadDir) {
        this.root = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @PostConstruct
    public void init() {
        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new IllegalStateException("Could not create the upload directory", e);
        }
    }

    public String storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Choose an image to upload");
        }
        if (file.getSize() > MAX_BYTES) {
            throw ApiException.badRequest("The image must be 5 MB or smaller");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        String extension = ALLOWED.get(contentType);
        if (extension == null) {
            throw ApiException.badRequest("Only JPEG, PNG, WEBP and GIF images are allowed");
        }
        String filename = UUID.randomUUID() + extension;
        try {
            byte[] data = file.getBytes();
            if (!matchesSignature(contentType, data)) {
                throw ApiException.badRequest("The file is not a valid image of the declared type");
            }
            Files.write(root.resolve(filename), data);
        } catch (IOException e) {
            throw new IllegalStateException("Could not save the image", e);
        }
        return "/api/files/" + filename;
    }

    private boolean matchesSignature(String contentType, byte[] data) {
        if (data.length < 12) {
            return false;
        }
        return switch (contentType) {
            case "image/png" -> (data[0] & 0xFF) == 0x89 && data[1] == 0x50 && data[2] == 0x4E && data[3] == 0x47;
            case "image/jpeg" -> (data[0] & 0xFF) == 0xFF && (data[1] & 0xFF) == 0xD8 && (data[2] & 0xFF) == 0xFF;
            case "image/gif" -> data[0] == 'G' && data[1] == 'I' && data[2] == 'F';
            case "image/webp" -> data[0] == 'R' && data[1] == 'I' && data[2] == 'F' && data[3] == 'F'
                    && data[8] == 'W' && data[9] == 'E' && data[10] == 'B' && data[11] == 'P';
            default -> false;
        };
    }

    public Resource load(String filename) {
        if (!filename.matches("[a-f0-9-]{36}\\.(jpg|png|webp|gif)")) {
            throw ApiException.notFound("File not found");
        }
        try {
            Path path = root.resolve(filename).normalize();
            if (!path.startsWith(root)) {
                throw ApiException.notFound("File not found");
            }
            Resource resource = new UrlResource(path.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw ApiException.notFound("File not found");
            }
            return resource;
        } catch (IOException e) {
            throw ApiException.notFound("File not found");
        }
    }

    public String contentType(String filename) {
        if (filename.endsWith(".png")) {
            return "image/png";
        }
        if (filename.endsWith(".webp")) {
            return "image/webp";
        }
        if (filename.endsWith(".gif")) {
            return "image/gif";
        }
        return "image/jpeg";
    }
}
