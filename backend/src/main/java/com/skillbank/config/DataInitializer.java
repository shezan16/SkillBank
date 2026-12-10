package com.skillbank.config;

import com.skillbank.entity.Community;
import com.skillbank.entity.CommunityMember;
import com.skillbank.entity.Connection;
import com.skillbank.entity.Conversation;
import com.skillbank.entity.Message;
import com.skillbank.entity.Post;
import com.skillbank.entity.Project;
import com.skillbank.entity.ProjectMember;
import com.skillbank.entity.ProjectSkill;
import com.skillbank.entity.Skill;
import com.skillbank.entity.StudentProfile;
import com.skillbank.entity.StudentSkill;
import com.skillbank.entity.University;
import com.skillbank.entity.User;
import com.skillbank.entity.enums.AccountStatus;
import com.skillbank.entity.enums.CommunityRole;
import com.skillbank.entity.enums.NotificationType;
import com.skillbank.entity.enums.PostVisibility;
import com.skillbank.entity.enums.Role;
import com.skillbank.entity.enums.SkillType;
import com.skillbank.repository.CommunityMemberRepository;
import com.skillbank.repository.CommunityRepository;
import com.skillbank.repository.ConnectionRepository;
import com.skillbank.repository.ConversationRepository;
import com.skillbank.repository.MessageRepository;
import com.skillbank.repository.NotificationRepository;
import com.skillbank.repository.PostRepository;
import com.skillbank.repository.ProjectMemberRepository;
import com.skillbank.repository.ProjectRepository;
import com.skillbank.repository.SkillRepository;
import com.skillbank.repository.StudentProfileRepository;
import com.skillbank.repository.StudentSkillRepository;
import com.skillbank.repository.UniversityRepository;
import com.skillbank.repository.UserRepository;
import com.skillbank.service.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Component
public class DataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final StudentProfileRepository profileRepository;
    private final UniversityRepository universityRepository;
    private final SkillRepository skillRepository;
    private final StudentSkillRepository studentSkillRepository;
    private final PostRepository postRepository;
    private final CommunityRepository communityRepository;
    private final CommunityMemberRepository communityMemberRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final ConnectionRepository connectionRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;

    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;
    private final boolean seedDemo;

    public DataInitializer(UserRepository userRepository,
                           StudentProfileRepository profileRepository,
                           UniversityRepository universityRepository,
                           SkillRepository skillRepository,
                           StudentSkillRepository studentSkillRepository,
                           PostRepository postRepository,
                           CommunityRepository communityRepository,
                           CommunityMemberRepository communityMemberRepository,
                           ProjectRepository projectRepository,
                           ProjectMemberRepository projectMemberRepository,
                           ConnectionRepository connectionRepository,
                           ConversationRepository conversationRepository,
                           MessageRepository messageRepository,
                           NotificationRepository notificationRepository,
                           NotificationService notificationService,
                           PasswordEncoder passwordEncoder,
                           @Value("${app.admin.email}") String adminEmail,
                           @Value("${app.admin.password:}") String adminPassword,
                           @Value("${app.admin.full-name}") String adminName,
                           @Value("${app.seed-demo:false}") boolean seedDemo) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.universityRepository = universityRepository;
        this.skillRepository = skillRepository;
        this.studentSkillRepository = studentSkillRepository;
        this.postRepository = postRepository;
        this.communityRepository = communityRepository;
        this.communityMemberRepository = communityMemberRepository;
        this.projectRepository = projectRepository;
        this.projectMemberRepository = projectMemberRepository;
        this.connectionRepository = connectionRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.notificationRepository = notificationRepository;
        this.notificationService = notificationService;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminName = adminName;
        this.seedDemo = seedDemo;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!adminEmail.isBlank() && !adminPassword.isBlank()
                && userRepository.findByEmailIgnoreCase(adminEmail).isEmpty()) {
            User admin = new User();
            admin.setFullName(adminName);
            admin.setEmail(adminEmail.toLowerCase());
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole(Role.ADMIN);
            admin.setStatus(AccountStatus.VERIFIED);
            userRepository.save(admin);
            log.info("Admin account created for {}", adminEmail);
        }
        if (seedDemo && userRepository.countByRole(Role.STUDENT) == 0) {
            seedDemoData();
            log.info("Demo students created (Password@123). Disable with SEED_DEMO=false.");
        }
    }

    private void seedDemoData() {
        String password = passwordEncoder.encode("Password@123");

        User aisha = student("Aisha Rahman", "aisha@skillbank.demo", password, "University of Melbourne",
                "Computer Science", 3, "Student passionate about AI, machine learning and full-stack development. Open to research and internship opportunities.");
        User marcus = student("Marcus Lee", "marcus@skillbank.demo", password, "University of Toronto",
                "Software Engineering", 4, "Full-stack developer who loves React, TypeScript and open-source healthcare tools.");
        User leila = student("Leila Khatri", "leila@skillbank.demo", password, "National University of Singapore",
                "Data Science", 2, "Data science student sharing notes on statistics, Python and analytics.");
        User rafael = student("Rafael Gomez", "rafael@skillbank.demo", password, "Universidad de Buenos Aires",
                "Civil Engineering", 5, "Building structural analysis tools for bridge prototypes.");
        User sunita = student("Sunita Mehra", "sunita@skillbank.demo", password, "IIT Bombay",
                "Mechanical Engineering", 3, "Thermodynamics tutor and MATLAB enthusiast.");
        User emily = student("Emily Chen", "emily@skillbank.demo", password, "University of Hong Kong",
                "Computer Science", 2, "UI/UX designer and frontend developer. Figma is my home.");

        link(aisha, "Java", SkillType.TEACH);
        link(aisha, "React", SkillType.TEACH);
        link(aisha, "Python", SkillType.LEARN);
        link(aisha, "Machine Learning", SkillType.LEARN);
        link(marcus, "React", SkillType.TEACH);
        link(marcus, "TypeScript", SkillType.TEACH);
        link(marcus, "UI/UX Design", SkillType.LEARN);
        link(leila, "Python", SkillType.TEACH);
        link(leila, "Data Analysis", SkillType.TEACH);
        link(leila, "React", SkillType.LEARN);
        link(rafael, "Python", SkillType.TEACH);
        link(rafael, "Finite Element Analysis", SkillType.TEACH);
        link(rafael, "Java", SkillType.LEARN);
        link(sunita, "Thermodynamics", SkillType.TEACH);
        link(sunita, "MATLAB", SkillType.TEACH);
        link(sunita, "Python", SkillType.LEARN);
        link(emily, "UI/UX Design", SkillType.TEACH);
        link(emily, "Figma", SkillType.TEACH);
        link(emily, "Java", SkillType.LEARN);

        post(marcus, "Seeking teammates for an open-source healthcare chatbot project. Looking for frontend devs with React and designers familiar with Figma. DM me if interested!");
        post(leila, "Just concluded a workshop on statistical learning - sharing slides and a small dataset for anyone who wants to practice. Check the comments for resources.");
        post(rafael, "Launched a small structural-analysis tool for bridge prototypes. Looking for peer feedback and collaborators with finite element experience.");
        post(sunita, "Hosting a study group for Thermodynamics exam prep this weekend. 10 seats available.");

        connect(aisha, marcus, AccountStatus.VERIFIED);
        connect(aisha, leila, AccountStatus.VERIFIED);
        connectionRepository.save(new Connection(emily, aisha));

        Community java = community("Java Developers", "Share Spring Boot patterns, JVM tips and backend architecture questions.", "Programming", aisha);
        community("Web Development", "React, Vue, CSS and everything that runs in a browser.", "Programming", marcus);
        community("AI & Machine Learning", "Paper reading groups, model tips and student research projects.", "Data", leila);
        community("Competitive Programming", "Weekly contest prep and algorithm discussions.", "Programming", rafael);
        community("Game Development", "Game jams, Unity, Godot and student indie projects.", "Creative", sunita);
        community("UI/UX Design", "Design critiques, Figma files and portfolio reviews.", "Design", emily);

        Post communityPost = new Post();
        communityPost.setAuthor(aisha);
        communityPost.setContent("Welcome to Java Developers! Introduce yourself and share what you are building this semester.");
        communityPost.setVisibility(PostVisibility.PUBLIC);
        communityPost.setCommunity(java);
        postRepository.save(communityPost);

        Project project = new Project();
        project.setOwner(aisha);
        project.setTitle("HealthTrack App");
        project.setDescription("A student health tracking app for campus clinics. We need a React Native developer and a UI/UX designer to join the core team.");
        project.setTeamSize(4);
        project.setDeadline(LocalDate.now().plusDays(30));
        project.getRequiredSkills().add(new ProjectSkill(project, skill("React Native")));
        project.getRequiredSkills().add(new ProjectSkill(project, skill("UI/UX Design")));
        projectRepository.save(project);
        projectMemberRepository.save(new ProjectMember(project, aisha, "OWNER"));

        Project eco = new Project();
        eco.setOwner(leila);
        eco.setTitle("EcoMonitor Dashboard");
        eco.setDescription("A dashboard that turns open climate data into simple campus sustainability reports. Looking for data analysts and Python developers.");
        eco.setTeamSize(3);
        eco.setDeadline(LocalDate.now().plusDays(45));
        eco.getRequiredSkills().add(new ProjectSkill(eco, skill("Data Analysis")));
        eco.getRequiredSkills().add(new ProjectSkill(eco, skill("Python")));
        projectRepository.save(eco);
        projectMemberRepository.save(new ProjectMember(eco, leila, "OWNER"));

        Conversation conversation = new Conversation();
        conversation.setUserOne(aisha);
        conversation.setUserTwo(marcus);
        conversation.setLastMessageAt(Instant.now());
        conversationRepository.save(conversation);
        Message message = new Message();
        message.setConversation(conversation);
        message.setSender(marcus);
        message.setContent("Hi Aisha, I saw your AI project post. Are you still looking for a frontend dev?");
        messageRepository.save(message);

        notificationService.notify(aisha, emily, NotificationType.CONNECTION_REQUEST,
                "Emily Chen sent you a connection request", emily.getId());
        notificationService.notify(aisha, marcus, NotificationType.NEW_MESSAGE,
                "New message from Marcus Lee", conversation.getId());

        log.info("Demo data ready: {} connections, {} posts, {} notifications",
                connectionRepository.count(), postRepository.count(), notificationRepository.count());
    }

    private User student(String name, String email, String password, String universityName,
                         String department, int semester, String bio) {
        University university = universityRepository.findByNameIgnoreCase(universityName)
                .orElseGet(() -> universityRepository.save(new University(universityName, null, null)));
        User user = new User();
        user.setFullName(name);
        user.setEmail(email);
        user.setPasswordHash(password);
        user.setRole(Role.STUDENT);
        user.setStatus(AccountStatus.VERIFIED);
        userRepository.save(user);
        StudentProfile profile = new StudentProfile();
        profile.setUser(user);
        profile.setUniversity(university);
        profile.setStudentId("DEMO-" + email.substring(0, email.indexOf('@')).toUpperCase());
        profile.setDepartment(department);
        profile.setSemester(semester);
        profile.setBio(bio);
        profile.setInterests("Open source, student research, hackathons");
        profileRepository.save(profile);
        return user;
    }

    private Skill skill(String name) {
        return skillRepository.findByNameIgnoreCase(name)
                .orElseGet(() -> skillRepository.save(new Skill(name)));
    }

    private void link(User user, String skillName, SkillType type) {
        StudentProfile profile = profileRepository.findByUserId(user.getId()).orElseThrow();
        studentSkillRepository.save(new StudentSkill(profile, skill(skillName), type));
    }

    private Post post(User author, String content) {
        Post post = new Post();
        post.setAuthor(author);
        post.setContent(content);
        post.setVisibility(PostVisibility.PUBLIC);
        return postRepository.save(post);
    }

    private Connection connect(User a, User b, AccountStatus ignored) {
        Connection connection = new Connection(a, b);
        connection.setStatus(com.skillbank.entity.enums.ConnectionStatus.ACCEPTED);
        return connectionRepository.save(connection);
    }

    private Community community(String name, String description, String category, User creator) {
        Community community = new Community();
        community.setName(name);
        community.setDescription(description);
        community.setCategory(category);
        community.setCreator(creator);
        communityRepository.save(community);
        communityMemberRepository.save(new CommunityMember(community, creator, CommunityRole.OWNER));
        List<User> members = new ArrayList<>(List.of(creator));
        members.forEach(member -> {
            if (!member.getId().equals(creator.getId())) {
                communityMemberRepository.save(new CommunityMember(community, member, CommunityRole.MEMBER));
            }
        });
        return community;
    }
}
