package com.freshcart.user.config;

import com.freshcart.user.entity.Role;
import com.freshcart.user.entity.User;
import com.freshcart.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        // Seed default system Administrator
        String adminEmail = "admin@freshcart.com";
        if (!userRepository.existsByEmail(adminEmail)) {
            User admin = new User(
                    "FreshCart Administrator",
                    adminEmail,
                    passwordEncoder.encode("Admin@12345"),
                    Role.ADMIN
            );
            userRepository.save(admin);
            log.info("Default administrator seeded: {}", adminEmail);
        }

        // Seed default customer
        String customerEmail = "customer@freshcart.com";
        if (!userRepository.existsByEmail(customerEmail)) {
            User customer = new User(
                    "Demo Customer",
                    customerEmail,
                    passwordEncoder.encode("Customer@12345"),
                    Role.CUSTOMER
            );
            userRepository.save(customer);
            log.info("Default customer seeded: {}", customerEmail);
        }
    }
}
