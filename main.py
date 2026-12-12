from dotenv import load_dotenv                      # package: python-dotenv, module: dotenv
import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions

load_dotenv(override=True)                          # loads ANTHROPIC_API_KEY from .env

PROMPT = """
Make a vanilla HTML + JS + CSS website for a game of Space Invaders.
Write the code to files in the current directory including index.html
"""

TOOLS = ["Read", "Write", "Edit", "Bash", "Glob", "Grep", "AskUserQuestion"]

async def main():
    options = ClaudeAgentOptions(
        allowed_tools=TOOLS,
        model="claude-opus-4-7",
        cwd=".",                                    # files land here
        permission_mode="acceptEdits",              # don't stall waiting on file-write approvals
    )
    async for message in query(prompt=PROMPT, options=options):
        print(message)

asyncio.run(main())