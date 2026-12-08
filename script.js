
const codeInput = document.getElementById("codeInput");
const language = document.getElementById("language");
const analyzeBtn = document.getElementById("analyzeBtn");
const clearBtn = document.getElementById("clearBtn");
const fileInput = document.getElementById("fileInput");
const fileName = document.getElementById("fileName");

const emptyState = document.getElementById("emptyState");
const results = document.getElementById("results");

// Load uploaded file
fileInput.addEventListener("change", function () {
    const file = this.files[0];

    if (!file) return;

    const allowed = [".js", ".py", ".java", ".txt", ".html", ".css"];
    const extension = file.name.substring(file.name.lastIndexOf(".")).toLowerCase();

    if (!allowed.includes(extension)) {
        alert("Please upload a supported source code file.");
        this.value = "";
        return;
    }

    if (file.size > 1024 * 1024) {
        alert("File size must be less than 1 MB.");
        this.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function (event) {
        codeInput.value = event.target.result;
        fileName.textContent = file.name;

        const extLanguage = {
            ".js": "javascript",
            ".py": "python",
            ".java": "java"
        };

        if (extLanguage[extension]) {
            language.value = extLanguage[extension];
        }
    };

    reader.onerror = function () {
        alert("Unable to read this file.");
    };

    reader.readAsText(file);
});


// Clear editor
clearBtn.addEventListener("click", function () {
    codeInput.value = "";
    fileInput.value = "";
    fileName.textContent = "No file selected";

    results.hidden = true;
    emptyState.hidden = false;
});


// Add an issue to report
function addIssue(list, type, title, description, line, suggestion) {
    list.push({
        type,
        title,
        description,
        line,
        suggestion
    });
}


// Main Analysis Function
function analyzeCode(code, lang) {

    const issues = [];
    const lines = code.split("\n");

    const trimmed = code.trim();

    if (!trimmed) {
        return null;
    }

    // Basic syntax checks for all languages
    const openCount = (code.match(/[\(\{\[]/g) || []).length;
    const closeCount = (code.match(/[\)\}\]]/g) || []).length;

    if (openCount !== closeCount) {
        addIssue(
            issues,
            "error",
            "Possible Bracket Mismatch",
            "The number of opening and closing brackets is different. Check your brackets carefully.",
            "-",
            "Match every opening bracket with its closing bracket."
        );
    }

    // Check empty code
    if (trimmed.length < 10) {
        addIssue(
            issues,
            "warning",
            "Very Short Code",
            "Your code is very short. Add the required logic and test cases.",
            "-",
            "Write complete and meaningful code."
        );
    }

    // JavaScript Checks
    if (lang === "javascript") {

        lines.forEach((line, index) => {
            const text = line.trim();

            if (/^\s*(var|let|const)\s+\w+\s*=\s*;/.test(line)) {
                addIssue(
                    issues,
                    "error",
                    "Empty Variable Assignment",
                    "A variable is declared without a value. This may cause unexpected results.",
                    index + 1,
                    "Assign a valid value to the variable."
                );
            }

            if (/\beval\s*\(/.test(line)) {
                addIssue(
                    issues,
                    "warning",
                    "Unsafe eval() Usage",
                    "eval() executes code dynamically and can create security vulnerabilities.",
                    index + 1,
                    "Avoid eval(). Use safer alternatives such as JSON.parse() when appropriate."
                );
            }

            if (/console\.log\s*\(/.test(line)) {
                addIssue(
                    issues,
                    "info",
                    "Console Logging",
                    "Console logging is useful for debugging, but unnecessary logs should be removed from production code.",
                    index + 1,
                    "Remove debugging logs before production."
                );
            }

            if (/document\.write\s*\(/.test(line)) {
                addIssue(
                    issues,
                    "warning",
                    "document.write() Usage",
                    "document.write() can replace the page content and create security or usability problems.",
                    index + 1,
                    "Use safer DOM methods such as textContent."
                );
            }

            if (/==(?!=)/.test(line)) {
                addIssue(
                    issues,
                    "warning",
                    "Loose Equality Operator",
                    "The == operator performs type conversion before comparison.",
                    index + 1,
                    "Consider using === for strict comparison."
                );
            }

            if (/\bdebugger\s*;?/.test(line)) {
                addIssue(
                    issues,
                    "warning",
                    "Debugger Statement",
                    "The debugger statement can pause execution during development.",
                    index + 1,
                    "Remove debugger statements before production."
                );
            }

            if (/^\s*(let|const|var)\s+\w+\s*=\s*undefined\s*;?/.test(line)) {
                addIssue(
                    issues,
                    "warning",
                    "Undefined Variable Value",
                    "This variable is explicitly assigned undefined.",
                    index + 1,
                    "Assign a meaningful initial value if required."
                );
            }
        });

        if (!/['"]use strict['"]/.test(code)) {
            addIssue(
                issues,
                "info",
                "Strict Mode Suggestion",
                "JavaScript strict mode helps catch certain coding mistakes.",
                "-",
                "Consider adding 'use strict'; at the beginning of suitable scripts."
            );
        }
    }

    // Python Checks
    if (lang === "python") {

        lines.forEach((line, index) => {
            const text = line.trim();

            if (/^\s*print\s*\(/.test(line)) {
                addIssue(
                    issues,
                    "info",
                    "Print Statement",
                    "Print statements are useful for debugging. Review unnecessary output in production.",
                    index + 1,
                    "Use logging when you need configurable application logs."
                );
            }

            if (/\beval\s*\(/.test(line) || /\bexec\s*\(/.test(line)) {
                addIssue(
                    issues,
                    "warning",
                    "Dynamic Code Execution",
                    "eval() or exec() can execute untrusted input and create serious security risks.",
                    index + 1,
                    "Avoid dynamic execution of untrusted data."
                );
            }

            if (/\bexcept\s*:/.test(text)) {
                addIssue(
                    issues,
                    "warning",
                    "Broad Exception Handling",
                    "A bare except clause catches almost every exception and may hide important errors.",
                    index + 1,
                    "Catch specific exception types."
                );
            }

            if (/^\s*import\s+\*/.test(line)) {
                addIssue(
                    issues,
                    "warning",
                    "Wildcard Import",
                    "Importing everything can make code harder to understand and maintain.",
                    index + 1,
                    "Import only the modules or names you need."
                );
            }

            if (/^\s*==\s*None/.test(text)) {
                addIssue(
                    issues,
                    "warning",
                    "None Comparison",
                    "Python recommends using identity comparison for None.",
                    index + 1,
                    "Use 'is None' or 'is not None'."
                );
            }
        });

        if (!/if\s+__name__\s*==\s*['"]__main__['"]/.test(code)) {
            addIssue(
                issues,
                "info",
                "Main Guard Suggestion",
                "A main guard helps prevent script code from running when the file is imported.",
                "-",
                "Consider using if __name__ == '__main__': when appropriate."
            );
        }
    }

    // Java Checks
    if (lang === "java") {

        lines.forEach((line, index) => {
            if (/\bSystem\.out\.print/.test(line)) {
                addIssue(
                    issues,
                    "info",
                    "Console Output",
                    "Console output is useful for testing. Use an appropriate logging framework in larger applications.",
                    index + 1,
                    "Use a logging framework for application logging."
                );
            }

            if (/\bcatch\s*\(\s*Exception\s+\w+\s*\)/.test(line)) {
                addIssue(
                    issues,
                    "warning",
                    "Broad Exception Catch",
                    "Catching the general Exception class can hide the exact cause of a problem.",
                    index + 1,
                    "Catch specific exceptions whenever possible."
                );
            }

            if (/==\s*null/.test(line)) {
                addIssue(
                    issues,
                    "info",
                    "Null Check",
                    "Check whether null is expected and handle it safely.",
                    index + 1,
                    "Consider using Objects.isNull() or a clear null-check."
                );
            }

            if (/Runtime\.getRuntime\(\)\.exec/.test(line)) {
                addIssue(
                    issues,
                    "warning",
                    "External Command Execution",
                    "Executing external commands with untrusted input can create command injection risks.",
                    index + 1,
                    "Validate input and avoid passing untrusted data to system commands."
                );
            }

            if (/System\.exit\s*\(/.test(line)) {
                addIssue(
                    issues,
                    "warning",
                    "System.exit() Usage",
                    "System.exit() terminates the entire Java application.",
                    index + 1,
                    "Use it only when terminating the application is intended."
                );
            }
        });

        if (!/\bclass\s+\w+/.test(code)) {
            addIssue(
                issues,
                "warning",
                "Class Declaration Not Found",
                "No Java class declaration was detected. A standard Java program requires a class.",
                "-",
                "Declare a class using public class ClassName."
            );
        }

        if (/public\s+static\s+void\s+main\s*\(/.test(code) === false) {
            addIssue(
                issues,
                "info",
                "Main Method Not Detected",
                "No standard Java main method was detected. This may be intentional for a library class.",
                "-",
                "For a standalone application, add public static void main(String[] args)."
            );
        }
    }

    // Duplicate code line detection
    const seen = new Set();

    lines.forEach((line, index) => {
        const text = line.trim();

        if (text.length > 15 && seen.has(text)) {
            addIssue(
                issues,
                "info",
                "Repeated Code Line",
                "This line appears more than once. Check whether the repetition is necessary.",
                index + 1,
                "Consider reusing a function or variable."
            );
        }

        if (text.length > 15) {
            seen.add(text);
        }
    });

    // Count checks
    const errors = issues.filter(i => i.type === "error").length;
    const warnings = issues.filter(i => i.type === "warning").length;
    const score = Math.max(0, 100 - (errors * 20) - (warnings * 10));

    return {
        issues,
        errors,
        warnings,
        score,
        good: Math.max(0, 5 - errors - warnings)
    };
}


// Display results
function displayResults(report, code) {

    emptyState.hidden = true;
    results.hidden = false;

    document.getElementById("score").innerHTML =
        report.score + "<span>/100</span>";

    document.getElementById("scorePercent").textContent =
        report.score + "%";

    document.getElementById("scoreCircle").style.background =
        `conic-gradient(#a78bfa ${report.score * 3.6}deg, #334155 0deg)`;

    document.getElementById("scoreMessage").textContent =
        report.score >= 80 ? "Excellent code quality!" :
        report.score >= 50 ? "Some improvements needed." :
        "Your code needs attention.";

    document.getElementById("errorCount").textContent = report.errors;
    document.getElementById("warningCount").textContent = report.warnings;
    document.getElementById("goodCount").textContent = report.good;

    const issuesList = document.getElementById("issuesList");
    issuesList.replaceChildren();

    if (report.issues.length === 0) {
        const card = document.createElement("div");
        card.className = "issue-card success";

        const heading = document.createElement("h4");
        heading.textContent = "✓ No common issues detected";

        const message = document.createElement("p");
        message.textContent = "Your code passed the available basic checks. This does not guarantee that the code is error-free.";

        card.append(heading, message);
        issuesList.appendChild(card);
    }

    report.issues.forEach(issue => {

        const card = document.createElement("div");
        card.className = "issue-card " + issue.type;

        const heading = document.createElement("h4");
        heading.textContent =
            issue.type.toUpperCase() + " · " + issue.title;

        const description = document.createElement("p");
        description.textContent = issue.description;

        const line = document.createElement("small");
        line.textContent = "Line: " + issue.line;

        const suggestion = document.createElement("small");
        suggestion.textContent = "Suggestion: " + issue.suggestion;

        card.append(heading, description, line, suggestion);
        issuesList.appendChild(card);
    });

    // Keep submitted code unchanged until an actual correction is available.
    document.getElementById("improvedCode").textContent =
        code + "\n\n// Review the suggestions above and apply the corrections.";

}


// Analyze Button
analyzeBtn.addEventListener("click", function () {

    const code = codeInput.value;
    const selectedLanguage = language.value;

    if (!code.trim()) {
        alert("Please paste or upload your code first!");
        codeInput.focus();
        return;
    }

    const report = analyzeCode(code, selectedLanguage);

    if (!report) {
        alert("Unable to analyze empty code.");
        return;
    }

    displayResults(report, code);

    results.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});


// Copy Improved Code
document.getElementById("copyBtn").addEventListener("click", async function () {

    const improvedCode = document.getElementById("improvedCode").textContent;

    try {
        await navigator.clipboard.writeText(improvedCode);
        this.textContent = "✓ Copied!";

        setTimeout(() => {
            this.textContent = "Copy Code";
        }, 2000);

    } catch (error) {
        alert("Copy failed. Please select and copy the code manually.");
    }
});
