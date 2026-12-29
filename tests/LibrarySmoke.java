package com.chasse.desktop;

/** Explicit integration test. --publish-example adds one useful guide, once per workspace. */
public final class LibrarySmoke {
    public static void main(String[] args) throws Exception {
        var client = new LibraryClient(AppConfig.load(new String[0]).library().orElseThrow());
        var starter = client.read("comparison-table", 1);
        if (!starter.source().contains("ComparisonTable")) throw new AssertionError();
        System.out.println("Java read and verified the comparison table.");
        if (args.length != 1 || !args[0].equals("--publish-example")) return;
        String name = "Rehearsal checklist";
        String description = "Check timing, readability and motion before presenting offline.";
        String source = """
                # Rehearsal checklist

                1. Say the main point in one sentence before showing the first slide.
                2. Run through the talk with a timer. Cut a detail before speeding up.
                3. Check the smallest code and table labels from the back of the room.
                4. Test every reveal with the keyboard, then step backward.
                """;
        var items = client.search(name, 0).items();
        var first = items.stream().filter(i -> i.title().equals(name)).findFirst();
        if (first.isPresent()) {
            System.out.println("Guide already exists. No changes made.");
            return;
        }
        var created = client.create(new LibraryClient.Input(name, description, "Writing skills", source));
        String revised = source + "5. Disconnect Wi-Fi and run the deck again with reduced motion enabled.\n";
        var change = new LibraryClient.Input(name, description, "Writing skills", revised);
        var saved = client.revise(created.id(), created.version(), change);
        if (saved.version() != 2 || !source.equals(client.read(created.id(), 1).source()) ||
                !revised.equals(client.read(created.id(), null).source())) throw new AssertionError();
        try {
            client.revise(created.id(), 1, change);
            throw new AssertionError("Stale revision accepted");
        } catch (LibraryClient.ApiError error) {
            if (error.status != 412) throw error;
        }
        System.out.println("Java created a guide, revised it, read both versions and rejected a stale update.");
    }
}
