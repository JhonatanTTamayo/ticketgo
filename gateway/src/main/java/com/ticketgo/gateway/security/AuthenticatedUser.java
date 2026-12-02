package com.ticketgo.gateway.security;

/** Identidad extraída de un JWT ya verificado. */
public record AuthenticatedUser(String id, String email, String role) {
}
