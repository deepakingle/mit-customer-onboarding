package com.mit.customeronboarding.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

/**
 * Fallback controller that forwards non-API, non-static-asset requests to the
 * React SPA's index.html, allowing client-side routing to handle the path.
 *
 * Spring MVC resolves more-specific mappings first, so:
 *  - /api/** paths handled by CustomerController take priority
 *  - /assets/** and other static files are served by the resource handler
 *  - Everything else falls through to this controller → index.html
 *
 * Requirements: 9.1, 9.2
 */
@Controller
public class SpaController {

    /**
     * Forwards any request that:
     *  - does NOT start with /api/
     *  - does NOT contain a file extension (i.e. not a static asset)
     * to index.html so React can handle client-side navigation.
     */
    @RequestMapping(value = {
            "/",
            "/{path:[^\\.]*}",
            "/{path:[^\\.]*}/{subPath:[^\\.]*}"
    })
    public String forward(HttpServletRequest request) {
        String uri = request.getRequestURI();
        // Let the resource handler deal with anything that looks like a file
        if (uri.contains(".")) {
            return null;
        }
        return "forward:/index.html";
    }
}
