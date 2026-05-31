-- MIT Customer Onboarding — Database Schema
-- Run this script manually against your local MySQL instance before starting the application.
-- Requirements: 1.1, 1.2, 1.3, 1.4, 1.5

CREATE SCHEMA IF NOT EXISTS mit_customer_onboarding;

USE mit_customer_onboarding;

CREATE TABLE IF NOT EXISTS customers (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    first_name     VARCHAR(100) NOT NULL,
    last_name      VARCHAR(100) NOT NULL,
    email          VARCHAR(255) NOT NULL UNIQUE,
    phone          VARCHAR(20)  NOT NULL,
    address_line1  VARCHAR(255) NOT NULL,
    address_line2  VARCHAR(255),
    city           VARCHAR(100) NOT NULL,
    state          VARCHAR(100) NOT NULL,
    postal_code    VARCHAR(20)  NOT NULL,
    country        VARCHAR(100) NOT NULL,
    card_number    VARCHAR(19)  NOT NULL,
    cvv            CHAR(3)      NOT NULL,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);
