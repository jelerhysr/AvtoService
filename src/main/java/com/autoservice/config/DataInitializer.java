package com.autoservice.config;

import com.autoservice.model.*;
import com.autoservice.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * DataInitializer - заполняет тестовые данные в базу данных
 * Порядок заполнения соответствует зависимостям в схеме БД:
 * 1. Clients (независимая)
 * 2. Mechanics (независимая)
 * 3. Services (независимая)
 * 4. Parts (независимая)
 * 5. Orders (зависит от Clients)
 * OrderLog и UsedParts - заполняются вручную
 */
@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired
    private ClientRepository clientRepository;
    
    @Autowired
    private MechanicRepository mechanicRepository;
    
    @Autowired
    private ServiceRepository serviceRepository;
    
    @Autowired
    private PartRepository partRepository;
    
    @Autowired
    private OrderRepository orderRepository;

    @Override
    @Transactional
    public void run(String... args) {
        System.out.println("Начало инициализации данных...");
        
        // 1. Заполняем Clients (независимая таблица)
        initializeClients();
        
        // 2. Заполняем Mechanics (независимая таблица)
        initializeMechanics();
        
        // 3. Заполняем Services (независимая таблица)
        initializeServices();
        
        // 4. Заполняем Parts (независимая таблица)
        initializeParts();
        
        // 5. Заполняем Orders (зависит от Clients)
        initializeOrders();
        
        // OrderLog и UsedParts - заполняются вручную, пропускаем
        
        System.out.println("Инициализация данных завершена!");
    }
    
    private void initializeClients() {
        if (clientRepository.count() > 0) {
            System.out.println("Клиенты уже заполнены. Пропускаем.");
            return;
        }
        
        List<Client> clients = List.of(
            Client.builder().fullName("Иванов Иван Иванович").phone("+7-900-123-45-67").build(),
            Client.builder().fullName("Петров Петр Петрович").phone("+7-900-234-56-78").build(),
            Client.builder().fullName("Сидоров Сидор Сидорович").phone("+7-900-345-67-89").build(),
            Client.builder().fullName("Кузнецова Мария Сергеевна").phone("+7-900-456-78-90").build(),
            Client.builder().fullName("Смирнов Алексей Владимирович").phone("+7-900-567-89-01").build()
        );
        
        clientRepository.saveAll(clients);
        System.out.println("Инициализировано " + clients.size() + " клиентов.");
    }
    
    private void initializeMechanics() {
        if (mechanicRepository.count() > 0) {
            System.out.println("Механики уже заполнены. Пропускаем.");
            return;
        }
        
        List<Mechanic> mechanics = List.of(
            Mechanic.builder()
                .fullName("Волков Дмитрий Анатольевич")
                .phone("+7-901-111-22-33")
                .specialization("Двигатель")
                .build(),
            Mechanic.builder()
                .fullName("Орлов Сергей Николаевич")
                .phone("+7-901-222-33-44")
                .specialization("Трансмиссия")
                .build(),
            Mechanic.builder()
                .fullName("Лебедев Андрей Викторович")
                .phone("+7-901-333-44-55")
                .specialization("Кузовной ремонт")
                .build(),
            Mechanic.builder()
                .fullName("Соколов Игорь Борисович")
                .phone("+7-901-444-55-66")
                .specialization("Электрика")
                .build()
        );
        
        mechanicRepository.saveAll(mechanics);
        System.out.println("Инициализировано " + mechanics.size() + " механиков.");
    }
    
    private void initializeServices() {
        if (serviceRepository.count() > 0) {
            System.out.println("Услуги уже заполнены. Пропускаем.");
            return;
        }
        
        List<Service> services = List.of(
            Service.builder().serviceName("Диагностика двигателя").price(2000.0).build(),
            Service.builder().serviceName("Замена масла").price(1500.0).build(),
            Service.builder().serviceName("Ремонт трансмиссии").price(8000.0).build(),
            Service.builder().serviceName("Покраска кузова").price(12000.0).build(),
            Service.builder().serviceName("Ремонт электрики").price(3000.0).build(),
            Service.builder().serviceName("Замена тормозных колодок").price(2500.0).build(),
            Service.builder().serviceName("Регулировка развала-схождения").price(1800.0).build()
        );
        
        serviceRepository.saveAll(services);
        System.out.println("Инициализировано " + services.size() + " услуг.");
    }
    
    private void initializeParts() {
        if (partRepository.count() > 0) {
            System.out.println("Запчасти уже заполнены. Пропускаем.");
            return;
        }
        
        List<Part> parts = List.of(
            Part.builder().partName("Масло моторное 5W-30").quantity(20).price(2500.0).build(),
            Part.builder().partName("Фильтр масляный").quantity(15).price(800.0).build(),
            Part.builder().partName("Тормозные колодки передние").quantity(10).price(3500.0).build(),
            Part.builder().partName("Тормозные колодки задние").quantity(10).price(2800.0).build(),
            Part.builder().partName("Свечи зажигания").quantity(30).price(450.0).build(),
            Part.builder().partName("Воздушный фильтр").quantity(25).price(1200.0).build(),
            Part.builder().partName("Аккумулятор").quantity(8).price(8500.0).build(),
            Part.builder().partName("Ремень ГРМ").quantity(12).price(3200.0).build()
        );
        
        partRepository.saveAll(parts);
        System.out.println("Инициализировано " + parts.size() + " запчастей.");
    }
    
    private void initializeOrders() {
        if (orderRepository.count() > 0) {
            System.out.println("Заказы уже заполнены. Пропускаем.");
            return;
        }
        
        List<Client> clients = clientRepository.findAll();
        if (clients.isEmpty()) {
            System.out.println("Нет клиентов для создания заказов.");
            return;
        }
        
        List<Order> orders = List.of(
            Order.builder()
                .client(clients.get(0))
                .carBrand("Toyota Camry")
                .totalPrice(5000.0)
                .build(),
            Order.builder()
                .client(clients.get(1))
                .carBrand("Honda Accord")
                .totalPrice(7500.0)
                .build(),
            Order.builder()
                .client(clients.get(2))
                .carBrand("BMW X5")
                .totalPrice(15000.0)
                .build(),
            Order.builder()
                .client(clients.get(0))
                .carBrand("Mercedes-Benz C-Class")
                .totalPrice(12000.0)
                .build(),
            Order.builder()
                .client(clients.get(3))
                .carBrand("Audi A4")
                .totalPrice(9000.0)
                .build(),
            Order.builder()
                .client(clients.get(4))
                .carBrand("Volkswagen Passat")
                .totalPrice(6000.0)
                .build(),
            Order.builder()
                .client(clients.get(1))
                .carBrand("Ford Focus")
                .totalPrice(4000.0)
                .build()
        );
        
        orderRepository.saveAll(orders);
        System.out.println("Инициализировано " + orders.size() + " заказов.");
    }
    
}
