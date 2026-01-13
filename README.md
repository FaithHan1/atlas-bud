AtlasBud – Social Travel Tracker

AtlasBud is a social travel tracking web application that allows users to record places they have visited, visualize their travel history on a globe, connect with friends, and discover new destinations through shared travel experiences. The application emphasizes social interaction, reviews, and database-driven recommendations.

This repository highlights my backend and database contributions to the project, developed as part of CS 411 (Database Systems).

Project Idea

The goal of AtlasBud is to give users a simple way to track where they have traveled and explore new destinations through their friends’ experiences. Users can log visits, write reviews, view shared trips, and receive recommendations based on social and travel patterns. Rather than focusing on itinerary planning, AtlasBud is designed as a lightweight social travel log and discovery tool.

Core Application Features

    -User registration and authentication

    -Add, edit, and delete travel visits

    -Globe-based visualization of visited places

    -Write and manage reviews for visits

    -Search for cities and view aggregated review data

    -Connect with friends and view shared travel history

    -Discover new destinations based on friends and public activity

My Contributions
Backend & API Development

    -Built REST endpoints for visits, reviews, and place search

    -Integrated backend logic with frontend pages for trips, reviews, and recommendations

Database Design & Schema Refinement

    -Simplified the Place table to include only attributes used by the backend

    -Removed unused attributes originally planned in early design stages

    -Helped refine schema choices based on real application needs

Advanced SQL & Stored Procedures

    -Implemented queries for shared visits, friend-based recommendations, and new destination discovery

    -Converted advanced queries into stored procedures for reuse and clarity

Triggers & Transactions

Implemented triggers to:
    -Maintain review counts automatically

    -Delete reviews when a visit is removed

    -Set friendship acceptance timestamps

    -Implemented transaction-based logic for friend recommendation analytics

Technical Highlights

    -Advanced SQL queries with joins, aggregation, and subqueries
    -Stored procedures for reusable recommendation logic
    -Triggers for automatic data consistency
    -Transaction handling for analytics and recommendation workflows

Tech Stack

    -Node.js
    -Express
    -MySQL
    -SQL (triggers, stored procedures, transactions)
    -React (frontend)
