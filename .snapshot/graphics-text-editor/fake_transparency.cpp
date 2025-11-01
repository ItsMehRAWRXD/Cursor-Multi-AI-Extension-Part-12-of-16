#include "graphics_wrapper.h"

void GraphicsWrapper::fake_transparency() {
    // Capture desktop background
    HDC desktop_dc = GetDC(NULL);
    HDC mem_dc = CreateCompatibleDC(desktop_dc);
    HBITMAP bg_bitmap = CreateCompatibleBitmap(desktop_dc, width, height);
    SelectObject(mem_dc, bg_bitmap);
    
    // Get window position
    HWND hwnd = WindowFromDC(hdc);
    RECT window_rect;
    GetWindowRect(hwnd, &window_rect);
    
    // Copy desktop area behind window
    BitBlt(mem_dc, 0, 0, width, height, desktop_dc, window_rect.left, window_rect.top, SRCCOPY);
    
    // Convert to OpenGL texture
    glEnable(GL_TEXTURE_2D);
    GLuint bg_texture;
    glGenTextures(1, &bg_texture);
    glBindTexture(GL_TEXTURE_2D, bg_texture);
    
    // Upload background as texture
    glTexImage2D(GL_TEXTURE_2D, 0, GL_RGB, width, height, 0, GL_BGR_EXT, GL_UNSIGNED_BYTE, NULL);
    
    // Render background first
    glBegin(GL_QUADS);
    glTexCoord2f(0, 0); glVertex2f(0, 0);
    glTexCoord2f(1, 0); glVertex2f(width, 0);
    glTexCoord2f(1, 1); glVertex2f(width, height);
    glTexCoord2f(0, 1); glVertex2f(0, height);
    glEnd();
    
    // Cleanup
    DeleteObject(bg_bitmap);
    DeleteDC(mem_dc);
    ReleaseDC(NULL, desktop_dc);
    glDeleteTextures(1, &bg_texture);
}